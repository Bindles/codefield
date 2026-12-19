// A dedicated VM per session. The runtime is loaded only when Ruby is selected.
import { rubyValueHistory } from './ruby-value-history.js';
let vm;
async function boot() {
  let failure;
  for (const [loader, binary] of [
    ['./vendor/runtimes/ruby.mjs','./vendor/runtimes/ruby+stdlib.wasm'],
    ['https://cdn.jsdelivr.net/npm/@ruby/wasm-wasi@2.10.1/dist/browser/+esm','https://cdn.jsdelivr.net/npm/@ruby/4.0-wasm-wasi@2.10.1/dist/ruby+stdlib.wasm']
  ]) {
    try {
      const {DefaultRubyVM}=await import(loader);
      const response=await fetch(binary,{signal:AbortSignal.timeout(25000)});
      if(!response.ok)throw Error('Ruby engine HTTP '+response.status);
      ({vm}=await DefaultRubyVM(await WebAssembly.compile(await response.arrayBuffer())));
      break;
    }catch(error){failure=error}
  }
  if(!vm)throw Error('Ruby could not start. Reconnect and run again, or rebuild the local runtime assets. '+failure?.message);
  vm.eval(`require 'js'
require 'json'
require 'stringio'
require 'set'
$codefield_binding = TOPLEVEL_BINDING

def __codefield_type_methods(type)
  klass = { 'String'=>String, 'Array'=>Array, 'Hash'=>Hash, 'Set'=>Set, 'Enumerator'=>Enumerator, 'Integer'=>Integer, 'Float'=>Float, 'Range'=>Range, 'Regexp'=>Regexp, 'Symbol'=>Symbol, 'Time'=>Time, 'TrueClass'=>TrueClass, 'FalseClass'=>FalseClass, 'NilClass'=>NilClass }[type]
  return [].to_json unless klass
  methods = klass.public_instance_methods
  owners = methods.to_h { |name| [name.to_s, klass.instance_method(name).owner.name] }
  { methods: methods.map(&:to_s).sort, owners: owners, receiver_type: klass.to_s }.to_json
end

def __codefield_complete(receiver, chain_json)
  chain = JSON.parse(chain_json)
  value = nil
  klass = case receiver
  when /\\A["']/ then String
  when /\\A\\[/ then Array
  else
    if receiver.match?(/\\A[A-Z][A-Za-z0-9_]*\\z/)
      return [].to_json unless Object.const_defined?(receiver, false) && !Object.autoload?(receiver)
      value = Object.const_get(receiver, false)
    else
      name = receiver.to_sym
      return [].to_json unless $codefield_binding.local_variable_defined?(name)
      value = $codefield_binding.local_variable_get(name)
    end
    Object.instance_method(:class).bind_call(value)
  end
  # Infer return classes for a small set of core methods. Never execute the chain.
  transitions = {
    String => { 'chars'=>Array, 'bytes'=>Array, 'lines'=>Array, 'codepoints'=>Array, 'split'=>Array,
      'upcase'=>String, 'downcase'=>String, 'capitalize'=>String, 'strip'=>String,
      'lstrip'=>String, 'rstrip'=>String, 'reverse'=>String, 'chomp'=>String,
      'chop'=>String, 'to_s'=>String },
    Array => { 'tally'=>Hash, 'reverse'=>Array, 'compact'=>Array, 'flatten'=>Array,
      'uniq'=>Array, 'sort'=>Array, 'shuffle'=>Array, 'to_a'=>Array, 'to_s'=>String },
    Hash => { 'keys'=>Array, 'values'=>Array, 'to_a'=>Array, 'to_s'=>String,
      'invert'=>Hash, 'compact'=>Hash },
    Set => { 'add'=>Set, 'to_set'=>Set, 'to_a'=>Array, 'union'=>Set, 'intersection'=>Set }
  }
  chain.each do |method|
    klass = transitions.fetch(klass, {})[method]
    return [].to_json unless klass
  end
  if chain.empty? && value
    return { methods: Object.instance_method(:public_methods).bind_call(value).map(&:to_s).sort, receiver_type: klass.to_s }.to_json
  end
  { methods: klass.public_instance_methods.map(&:to_s).sort, receiver_type: klass.to_s }.to_json
rescue StandardError
  [].to_json
end

${rubyValueHistory}

def __codefield_bounded(text)
  return [text, false] if text.length <= 200_000
  [text.slice(0, 200_000), true]
end

class CodefieldOutputLimitError < StandardError; end

# Bounded stdout/stderr: keep the first 200,000 characters and stop a
# runaway print loop while it is running, not after it fills memory.
class CodefieldBoundedIO < StringIO
  attr_reader :limited
  def initialize(limit = 200_000)
    super()
    @limit = limit
    @limited = false
  end
  def write(*objects)
    total = 0
    objects.each do |object|
      text = object.to_s
      if string.length + text.length > @limit
        room = @limit - string.length
        super(text[0, room]) if room > 0
        @limited = true
        raise CodefieldOutputLimitError, 'Output limit reached (200,000 characters). Run stopped.'
      end
      total += super(text)
    end
    total
  end
  def <<(object)
    write(object)
    self
  end
end

def __codefield_io_result(io)
  text = io.string
  limited = io.limited || text.length > 200_000
  [limited ? text.slice(0, 200_000) : text, limited]
end

def __codefield_error_text(value, limit)
  text = value.to_s.scrub.gsub(/\\e\\[[\\d;]*m/, '')
  text = text[0, limit] + '…' if text.length > limit
  text
end

# Ruby keeps the source location in backtrace_locations. Keep only frames that
# belong to the learner's program; the worker wrapper and Kernel#eval are noise.
def __codefield_error_info(error)
  text = __codefield_error_text(error.message, 12_000)
  class_name = error.class.name.to_s
  locations = error.backtrace_locations || []
  frames = locations.filter_map do |location|
    next unless location.path.to_s == '(playground)'
    { 'line' => location.lineno, 'label' => location.base_label.to_s, 'path' => '(playground)' }
  end.first(16)
  line = frames.first && frames.first['line']
  line ||= text[/\\A\\(playground\\):(\\d+):/, 1]&.to_i
  first = text.lines.first.to_s.strip.sub(/\\A\\(playground\\):\\d+:\\s*/, '')
  summary = if class_name == 'SyntaxError'
    notes = text.lines.filter_map do |row|
      match = row.match(/\\^\\s+(.+)$/)
      match && match[1].strip
    end.uniq
    notes.first || first
  else
    first
  end
  summary = class_name if summary.empty?
  { 'runtime' => 'ruby', 'class' => class_name, 'message' => summary, 'detail' => text, 'line' => line, 'frames' => frames }
end

def __codefield_run(source, observe)
  previous_stdout, previous_stderr = $stdout, $stderr
  output, errors = CodefieldBoundedIO.new, CodefieldBoundedIO.new
  $stdout, $stderr = output, errors
  # IRB-style underscore carries the last result into the next entry.
  $codefield_binding.local_variable_set(:_, $codefield_last) if defined?($codefield_last)
  begin
    history = CodefieldValueHistory.new if observe
    program = -> { eval(source, $codefield_binding, '(playground)') }
    value = history ? history.run($codefield_binding, &program) : program.call
    $codefield_last = value
    $codefield_binding.local_variable_set(:_, value)
    history&.record('Result', value, nil)
    output_text, output_limited = __codefield_io_result(output)
    error_text, error_limited = __codefield_io_result(errors)
    # Give the Value lens real JSON for the shapes people inspect most. Plain
    # inspect output stays the transcript's display text.
    visual_json = begin
      (value.is_a?(Array) || value.is_a?(Hash)) ? value.to_json : nil
    rescue Exception
      nil
    end
    { ok: true, value: value.inspect, type: value.class.to_s, visualJson: visual_json, output: output_text, outputLimited: output_limited, stderr: error_text, errorLimited: error_limited,
      methods: value.methods.map(&:to_s).sort.take(200), observations: history&.entries, observationsLimited: history&.limited }.to_json
  rescue Exception => error
    output_text, output_limited = __codefield_io_result(output)
    error_text, error_limited = __codefield_io_result(errors)
    info = begin
      if error.is_a?(CodefieldOutputLimitError)
        { 'runtime' => 'ruby', 'class' => 'OutputLimitError', 'message' => error.message, 'detail' => error.message, 'line' => nil, 'frames' => [] }
      else
        __codefield_error_info(error)
      end
    rescue Exception
      { 'class' => error.class.to_s, 'message' => 'Ruby stopped.', 'detail' => '', 'line' => nil, 'frames' => [] }
    end
    error_message = error.is_a?(CodefieldOutputLimitError) ? info['message'] : "#{info['class']}: #{info['message']}"
    { ok: false, error: error_message, errorInfo: info, output: output_text, outputLimited: output_limited, stderr: error_text, errorLimited: error_limited,
      observations: history&.entries, observationsLimited: history&.limited }.to_json
  ensure
    $stdout, $stderr = previous_stdout, previous_stderr
  end
end`);
  self.postMessage({type:'ready'});
}
self.onmessage = async event => {
  try {
    if (event.data.type === 'init') { await boot(); return; }
    if (event.data.type === 'block-library') {
      const json=vm.eval(`ObjectSpace.each_object(Module).each_with_object({}) do |mod, groups|
        name = mod.name
        next unless name && name.match?(/\\A[A-Z]\\w*(?:::[A-Z]\\w*)*\\z/)
        groups[name] = mod.public_instance_methods.to_h { |m| [m.to_s, 'method'] }
        groups[name + ' static'] = mod.singleton_methods(false).to_h { |m| [m.to_s, 'static'] }
      end.to_json`).toString();
      self.postMessage({type:'block-library',groups:JSON.parse(json)});return;
    }
    if (event.data.type === 'complete') {
      self.__codefieldReceiver = event.data.receiver;
      self.__codefieldChain = JSON.stringify(event.data.chain || []);
      self.__codefieldStaticType = event.data.staticType || '';
      const result = vm.eval(event.data.staticType ? '__codefield_type_methods(JS.global[:__codefieldStaticType].to_s)' : '__codefield_complete(JS.global[:__codefieldReceiver].to_s, JS.global[:__codefieldChain].to_s)').toString();
      const data = JSON.parse(result);
      self.postMessage({type:'completion', id:event.data.id, methods:Array.isArray(data) ? data : data.methods, owners:data.owners || {}, receiverType:data.receiver_type || null});
      return;
    }
    if (event.data.type === 'run') {
      self.__codefieldSource = event.data.code;
      const result = vm.eval(`__codefield_run(JS.global[:__codefieldSource].to_s, ${event.data.observe === true ? 'true' : 'false'})`).toString();
      self.postMessage({type:'result', id:event.data?.id, result:JSON.parse(result)});
    }
  } catch (error) { self.postMessage({type:'failure', id:event.data?.id, error:String(error?.message || error)}); }
};
