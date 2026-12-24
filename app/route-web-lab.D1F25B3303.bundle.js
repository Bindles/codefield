import"./route-chunk-N6KYWAQ7.js";import"./route-chunk-T5BNKHQU.js";import"./route-chunk-KVK4BI4M.js";import{f as oe}from"./route-chunk-LE5TSC4N.js";import"./route-chunk-XF5TYO7P.js";import"./route-chunk-HW4RVHEU.js";import"./route-chunk-5OYKV3IA.js";import"./route-chunk-X5DPJEPD.js";import"./route-chunk-PNKQKP2Z.js";import"./route-chunk-M4OWZMGF.js";import"./route-chunk-2EDS3P3C.js";import{b as ae}from"./route-chunk-QXEK7SRA.js";import"./route-chunk-BMTKM2IB.js";import"./route-chunk-LQQDWXT2.js";import"./route-chunk-OQ2RU2NT.js";import"./route-chunk-MA3NXKG3.js";import"./route-chunk-WY6D22UA.js";import"./route-chunk-BJ355XYV.js";import"./route-chunk-XJSYMS5B.js";import"./route-chunk-V3LI7QBN.js";import"./route-chunk-FNDCP3K7.js";import"./route-chunk-OUIS5XAM.js";import"./route-chunk-WYZ46D6I.js";import"./route-chunk-JWTYL473.js";import"./route-chunk-VTXNIECG.js";import"./route-chunk-C7LIGPNB.js";import"./route-chunk-OBAGAYEQ.js";import"./route-chunk-L6XF7KEB.js";import"./route-chunk-D5KL5I3X.js";import"./route-chunk-OOMBZ5QK.js";import"./route-chunk-M7GFFJDZ.js";import"./route-chunk-INQCH3BG.js";import"./route-chunk-UGI44BVU.js";var ve=new TextEncoder;function ne(e=""){return[...ve.encode(String(e))].map(t=>t.toString(16).padStart(2,"0")).join("")}function xe(e=""){return String(e).split(`
`).filter(t=>!/^\s*require\s+['"]sinatra(?:\/[^'"]*)?['"]\s*$/.test(t)).join(`
`)}function G(e,t){let o=[],a=String(e).split("/").map(i=>i.startsWith(":")?(o.push(i.slice(1)),"([^/]+)"):i.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("/"),n=new RegExp(`^${a}$`).exec(String(t));return n?Object.fromEntries(o.map((i,s)=>[i,decodeURIComponent(n[s+1]||"")])):null}function M(e=""){let t=[],o=/^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"]\s+do\b/gm,a;for(;a=o.exec(String(e));)t.push({method:a[1].toUpperCase(),path:a[2]});return t}function D(e=""){let t=new Map,o=u=>t.set(`${u.method} ${u.path}`,u),a=u=>{let[f,b]=String(u||"").split("#");return f&&b?{controller:f,action:b}:null},n=String(e||"").replace(/^\s*#.*$/gm,""),i=/\broot\s+['"]([^'"]+)['"]/.exec(n);if(i?.[1]){let u=a(i[1]);u&&o({method:"GET",path:"/",...u})}let s=/\bresources\s+:([a-z_][a-z0-9_]*)([^\n]*)/g,l;for(;l=s.exec(n);){let u=l[1],f=`/${u}`,b=l[2]||"",m=h=>(h.match(/[a-z_]+/g)||[]).filter(T=>["index","new","create","show","edit","update","destroy"].includes(T)),g=/\bonly:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(b),S=/\bexcept:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(b),q=g?new Set(m(g[1]||g[2]||g[3])):S?new Set(["index","new","create","show","edit","update","destroy"].filter(h=>!m(S[1]||S[2]||S[3]).includes(h))):null,_=(h,T,A)=>{(!q||q.has(A))&&o({method:h,path:T,controller:u,action:A})};_("GET",f,"index"),_("GET",f+"/new","new"),_("POST",f,"create"),_("GET",f+"/:id","show"),_("GET",f+"/:id/edit","edit"),_("PATCH",f+"/:id","update"),_("PUT",f+"/:id","update"),_("DELETE",f+"/:id","destroy")}let c=/^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"](?:\s*=>\s*|\s*,\s*to:\s*)['"]([^'"]+)['"]/gm,p;for(;p=c.exec(n);){let u=a(p[3]);u&&o({method:p[1].toUpperCase(),path:p[2],...u})}return[...t.values()]}function z(e,t,o){let a=String(t||"GET").toUpperCase(),n=e.filter(i=>i.method===a||a==="HEAD"&&i.method==="GET").sort((i,s)=>Number(i.path.includes(":"))-Number(s.path.includes(":")));for(let i of n){let s=G(i.path,o);if(s)return{route:i,params:s}}return null}function $e(e=""){let t=String(e).replace(/\r\n?/g,`
`).split(`
`),o={};for(let a=0;a<t.length;a+=1){let n=/^([ \t]*)def\s+([a-zA-Z_]\w*[!?=]?)/.exec(t[a]);if(!n)continue;let i=n[1].length,s=n[2],l=[t[a]],c=a+1;for(;c<t.length&&(l.push(t[c]),!(/^([ \t]*)end\s*(?:#.*)?$/.test(t[c])&&t[c].match(/^([ \t]*)/)[1].length===i));c+=1);o[s]=l.join(`
`),a=Math.max(a,c)}return o}function Ee(e){return`[${JSON.stringify(ne(e))}].pack('H*').force_encoding('UTF-8')`}function B(e){return`JSON.parse([${JSON.stringify(ne(JSON.stringify(e)))}].pack('H*').force_encoding('UTF-8'))`}function se({files:e={},request:t={}}={}){let o=e["app.rb"]??e["app.rb.txt"]??"",a=xe(o),n=Object.fromEntries(Object.entries(e).filter(([s])=>/\.(erb|html?)$/i.test(s))),i={app:a,files:n};return String.raw`require 'json'
require 'stringio'
require 'erb'
require 'cgi'

$cf_app = __APP__
$cf_files = __FILES__
$cf_request = __REQUEST__
$cf_routes = []
$cf_before = []
$cf_params = {}
$cf_status = 200
$cf_headers = { 'Content-Type' => 'text/html; charset=utf-8' }
$cf_layout = nil
$cf_binding = TOPLEVEL_BINDING

def get(path, &block); $cf_routes << ['GET', path, block]; end
def post(path, &block); $cf_routes << ['POST', path, block]; end
def put(path, &block); $cf_routes << ['PUT', path, block]; end
def patch(path, &block); $cf_routes << ['PATCH', path, block]; end
def delete(path, &block); $cf_routes << ['DELETE', path, block]; end
def before(&block); $cf_before << block; end

def __cf_indifferent(hash)
  (hash || {}).each_with_object({}) do |(key, value), result|
    value = __cf_indifferent(value) if value.is_a?(Hash)
    result[key] = value
    result[key.to_sym] = value if key.is_a?(String)
    result[key.to_s] = value if key.is_a?(Symbol)
  end
end

def params
  __cf_indifferent($cf_params)
end

def status(value = nil)
  $cf_status = value unless value.nil?
  $cf_status
end

def headers(hash = nil)
  $cf_headers.merge!(hash) if hash
  $cf_headers
end

def content_type(value)
  $cf_headers['Content-Type'] = value
end

def layout(name)
  $cf_layout = name
end

def h(value)
  ERB::Util.html_escape(value.to_s)
end

def erb(name, options = {})
  path = "views/#{name}.erb"
  source = $cf_files[path] || $cf_files[name.to_s] || raise("Missing template #{path}")
  body = ERB.new(source).result($cf_binding)
  layout_name = options[:layout] || $cf_layout
  if layout_name
    layout_path = "views/#{layout_name}.erb"
    layout_source = $cf_files[layout_path] || $cf_files[layout_name.to_s] || raise("Missing layout #{layout_path}")
    layout_source = layout_source.gsub(/<%=\s*yield\s*%>/) { body }
    body = ERB.new(layout_source).result($cf_binding)
  end
  body
end

def redirect(path, code = 302)
  $cf_status = code
  $cf_headers['Location'] = path
  throw :__cf_halt, ''
end

def halt(body = '', code = nil)
  $cf_status = code if code
  throw :__cf_halt, body.to_s
end

def __cf_match(pattern, path)
  names = []
  source = pattern.split('/', -1).map do |part|
    if part.start_with?(':')
      names << part[1..]
      '([^/]+)'
    else
      Regexp.escape(part)
    end
  end.join('/')
  match = Regexp.new("^#{source}$").match(path)
  return nil unless match
  names.each_with_index.to_h { |name, index| [name, CGI.unescape(match[index + 1])] }
end

def __cf_dispatch
  request = $cf_request
  path = request['path'].to_s
  $cf_params = {}
  (request['query'] || {}).each { |key, value| $cf_params[key] = value }
  (request['body'] || {}).each { |key, value| $cf_params[key] = value }
  matched = nil
  $cf_routes.each do |method, pattern, block|
    next unless method == request['method'].to_s.upcase
    captures = __cf_match(pattern, path)
    next unless captures
    captures.each { |key, value| $cf_params[key] = value }
    matched = [method, pattern, block]
    break
  end
  body = catch(:__cf_halt) do
    $cf_before.each(&:call)
    if matched
      result = matched[2].call
      result.nil? ? '' : result.to_s
    else
      $cf_status = 404
      '<h1>404</h1><p>No route matched the request.</p>'
    end
  end
  {
    status: $cf_status,
    headers: $cf_headers,
    body: body.to_s,
    route: matched ? "#{matched[0]} #{matched[1]}" : nil
  }
end

previous_stdout = $stdout
previous_stderr = $stderr
$stdout = StringIO.new
$stderr = StringIO.new
begin
  eval($cf_app, $cf_binding, '(app.rb)')
  response = __cf_dispatch
rescue Exception => error
  response = {
    status: 500,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Application error</h1><pre>#{ERB::Util.html_escape("#{error.class}: #{error.message}")}</pre>",
    error: "#{error.class}: #{error.message}",
    route: nil
  }
ensure
  $stdout = previous_stdout
  $stderr = previous_stderr
end
print JSON.generate(response)`.replace("__APP__",Ee(a)).replace("__FILES__",B(n)).replace("__REQUEST__",B({method:String(t.method||"GET").toUpperCase(),path:String(t.path||"/"),query:t.query||{},body:t.body||{}}))}function Se(e){let t=e["db/seeds.rb"]||"",o=[],a=/Book\.create!?\(([\s\S]*?)\)/g,n;for(;n=a.exec(t);){let i=n[1],s=/title:\s*['"]([^'"]+)['"]/.exec(i)?.[1],l=Number(/pages:\s*(\d+)/.exec(i)?.[1]||0);s&&o.push({title:s,pages:l})}return o}function Te(e,t,o){return[`app/views/${t}/${o}.html.erb`,`app/views/${t}/${o}.erb`,`app/views/${t}/${o}.html`].find(n=>e[n])||""}function Fe(e){return e["app/views/layouts/application.html.erb"]||e["app/views/layouts/application.erb"]||""}function ie({files:e={},request:t={},books:o=null}={}){let a=D(e["config/routes.rb"]||""),n=z(a,t.method||"GET",t.path||"/"),s=(Array.isArray(o)?o:Se(e)).map((h,T)=>({...h,id:h.id||T+1}));if(!n)return String.raw`require 'json'
response = {
  status: 404,
  headers: { 'Content-Type' => 'text/html; charset=utf-8' },
  body: '<h1>404</h1><p>No route matched the request.</p>',
  route: nil,
  books: __BOOKS__
}
print JSON.generate(response)`.replace("__BOOKS__",B(s));let l=n.route.controller||"books",c=n.route.action||"index",p=e[`app/controllers/${l}_controller.rb`]||"",u=$e(p),f={edit:`def edit
  @book = Book.find(params[:id])
  render :edit
end`,update:`def update
  @book = Book.find(params[:id])
  if @book.update(book_params)
    redirect_to "/books/#{@book.id}"
  else
    render :edit, status: :unprocessable_entity
  end
end`,destroy:`def destroy
  @book = Book.find(params[:id])
  @book.destroy
  redirect_to "/books"
end`},b=u[c]||f[c]||`def ${c}
  render :${c}
end`,m=Object.entries(u).filter(([h])=>!["index","show","new","create","edit","update","destroy"].includes(h)).map(([,h])=>h).join(`
`),S=Object.fromEntries(["index","show","new","create","edit","update","destroy"].map(h=>{let A=Te(e,l,h==="create"?"new":h==="update"?"edit":h);return[h,A?e[A]:""]})),q=Fe(e),_={action:c,params:n.params||{},body:t.body||{},query:t.query||{},views:S,layout:q,actionMethod:b,helperMethods:m,books:s,controller:l};return String.raw`require 'json'
require 'stringio'
require 'erb'

$cf_payload = __PAYLOAD__
$cf_books = $cf_payload['books'].map { |book| { id: book['id'], title: book['title'], pages: book['pages'].to_i } }
$cf_books.each_with_index { |book, index| book[:id] ||= index + 1 }

class PreviewParams
  def initialize(hash = {})
    @hash = hash || {}
  end
  def [](key)
    @hash[key.to_s] || @hash[key.to_sym]
  end
  def require(key)
    value = self[key]
    raise "Missing parameter: #{key}" if value.nil?
    PreviewParams.new(value)
  end
  def permit(*keys)
    keys.each_with_object({}) do |key, result|
      value = self[key]
      result[key.to_s] = value unless value.nil?
    end
  end
  def to_h
    @hash
  end
end

class PreviewNotFound < StandardError; end

class Book
  attr_accessor :id, :title, :pages
  def initialize(attrs = {})
    attrs = attrs.to_h if attrs.respond_to?(:to_h)
    @id = attrs['id'] || attrs[:id]
    @title = attrs['title'] || attrs[:title]
    @pages = (attrs['pages'] || attrs[:pages]).to_i
    @errors = []
  end
  def save
    @errors = []
    @errors << "Title can't be blank" if @title.to_s.strip.empty?
    @errors << "Pages must be greater than 0" if @pages <= 0
    return false unless @errors.empty?
    if @id.nil?
      @id = ($cf_books.map { |book| book[:id] }.compact.max || 0) + 1
      $cf_books << { id: @id, title: @title, pages: @pages }
    else
      row = $cf_books.find { |book| book[:id].to_s == @id.to_s }
      row[:title] = @title if row
      row[:pages] = @pages if row
    end
    true
  end
  def errors
    @errors
  end
  def update(attrs)
    attrs = attrs.to_h if attrs.respond_to?(:to_h)
    @title = attrs['title'] || attrs[:title]
    @pages = (attrs['pages'] || attrs[:pages]).to_i
    save
  end
  def destroy
    $cf_books.reject! { |book| book[:id].to_s == @id.to_s }
    true
  end
  def self.all
    $cf_books.map { |book| new(book) }
  end
  def self.find(id)
    row = $cf_books.find { |book| book[:id].to_s == id.to_s }
    raise PreviewNotFound, "Book #{id} was not found" unless row
    new(row)
  end
  def self.order(*)
    all.sort_by(&:title)
  end
end

class PreviewController
  def initialize(params)
    @params = PreviewParams.new(params)
  end
  def params
    @params
  end
  def render(name, **options)
    @render = name
    @status = options[:status] || 200
    ''
  end
  def redirect_to(path, **options)
    @redirect = path
    @status = options[:status] || 302
    ''
  end
  def book_path(book)
    "/books/#{book.id}"
  end
  def books_path
    '/books'
  end
  def h(value)
    ERB::Util.html_escape(value.to_s)
  end
  __ACTION__
  __HELPERS__
end

def __cf_status_code(value)
  return 422 if value == :unprocessable_entity
  return 404 if value == :not_found
  return 201 if value == :created
  return 204 if value == :no_content
  value.to_i
end

params = PreviewParams.new($cf_payload['params'].merge($cf_payload['query']).merge($cf_payload['body']))
controller = PreviewController.new(params)
previous_stdout = $stdout
previous_stderr = $stderr
$stdout = StringIO.new
$stderr = StringIO.new
begin
  controller.send($cf_payload['action'])
  template = (controller.instance_variable_get(:@render) || $cf_payload['action']).to_s
  status = __cf_status_code(controller.instance_variable_get(:@status) || 200)
  redirect = controller.instance_variable_get(:@redirect)
  body = ''
  unless redirect
    view = ($cf_payload['views'] || {})[template].to_s
    if view.empty?
      status = 500
      body = "<h1>Missing template</h1><p>No view exists for <code>#{ERB::Util.html_escape(template)}</code>.</p>"
    else
      body = controller.instance_eval { ERB.new(view).result(binding) }
      layout = $cf_payload['layout']
      if layout && !layout.empty?
        layout = layout.gsub(/<%=\s*yield\s*%>/) { body }
        body = controller.instance_eval { ERB.new(layout).result(binding) }
      end
    end
  end
  response = {
    status: status,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: body,
    redirect: redirect,
    route: "#{$cf_payload['action']}",
    books: $cf_books
  }
rescue PreviewNotFound => error
  response = {
    status: 404,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Not found</h1><p>#{ERB::Util.html_escape(error.message)}</p>",
    error: "#{error.class}: #{error.message}",
    route: $cf_payload['action'],
    books: $cf_books
  }
rescue Exception => error
  response = {
    status: 500,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Rails preview error</h1><pre>#{ERB::Util.html_escape("#{error.class}: #{error.message}")}</pre>",
    error: "#{error.class}: #{error.message}",
    route: $cf_payload['action'],
    books: $cf_books
  }
ensure
  $stdout = previous_stdout
  $stderr = previous_stderr
end
print JSON.generate(response)`.replace("__PAYLOAD__",B(_)).replace("__ACTION__",b).replace("__HELPERS__",m)}function Re(e,t){return`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${e}</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #f4f1e8; color: #1d2925; }
    main { max-width: 720px; margin: 0 auto; background: #fffdf7; border: 1px solid #d8d0bd; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #2d2a2014; }
    h1 { margin-top: 0; letter-spacing: -.04em; }
    a { color: #166b54; }
    input, button { font: inherit; }
    input { width: 100%; box-sizing: border-box; padding: 9px 11px; margin: 4px 0 12px; border: 1px solid #b9b09d; border-radius: 8px; background: #fff; }
    button { padding: 9px 14px; border: 0; border-radius: 8px; background: #166b54; color: #fff; font-weight: 700; cursor: pointer; }
    .muted { color: #6b6559; }
    .nav { display: flex; gap: 14px; margin-bottom: 20px; }
    .pill { display: inline-block; padding: 5px 9px; border-radius: 999px; background: #dff3ea; color: #165b47; font-size: 12px; font-weight: 700; }
    .error { color: #8d2f2f; }
  </style>
</head>
<body><main>${t}</main></body>
</html>`}var Ce={framework:"sinatra",title:"Palindrome Lab",description:"A complete Sinatra route, a form post, params, and an ERB layout.",entry:"app.rb",files:{"app.rb":String.raw`get "/" do
  @title = "Palindrome Detector"
  @phrase = "A man, a plan, a canal, panama"
  @result = nil
  erb :index, layout: :layout
end

post "/check" do
  @title = "Palindrome Detector"
  @phrase = params[:phrase].to_s
  normalized = @phrase.downcase.gsub(/[^a-z0-9]/, "")
  @result = normalized == normalized.reverse
  erb :index, layout: :layout
end

get "/about" do
  @title = "About this lab"
  erb :about, layout: :layout
end`,"views/layout.erb":String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title><%= h @title %></title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #f4f1e8; color: #1d2925; }
    main { max-width: 640px; margin: 0 auto; background: #fffdf7; border: 1px solid #d8d0bd; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #2d2a2014; }
    h1 { margin: 0 0 8px; font-size: 2rem; letter-spacing: -.05em; }
    p { line-height: 1.55; }
    a { color: #166b54; }
    form { display: grid; gap: 8px; margin: 20px 0; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #b9b09d; border-radius: 8px; font: inherit; background: #fff; }
    button { padding: 10px 14px; border: 0; border-radius: 8px; background: #166b54; color: #fff; font-weight: 700; cursor: pointer; }
    .yes { color: #166b54; font-weight: 800; }
    .no { color: #9a3f2f; font-weight: 800; }
    .muted { color: #6b6559; font-size: 13px; }
    nav { display: flex; gap: 14px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <main>
    <nav><a href="/">Detector</a><a href="/about">About</a></nav>
    <%= yield %>
  </main>
</body>
</html>`,"views/index.erb":String.raw`<h1><%= h @title %></h1>
<p class="muted">A palindrome reads the same forwards and backwards once punctuation and spaces are ignored.</p>

<form method="post" action="/check">
  <label for="phrase">Your phrase</label>
  <input id="phrase" name="phrase" value="<%= h @phrase %>" autocomplete="off">
  <button type="submit">Check the phrase</button>
</form>

<% if @result == true %>
  <p class="yes">Yes — that phrase is a palindrome.</p>
<% elsif @result == false %>
  <p class="no">Not quite — that phrase is not a palindrome.</p>
<% end %>`,"views/about.erb":String.raw`<h1><%= h @title %></h1>
<p>This app is running entirely in your browser. The Ruby route block executed in a WebAssembly VM, then ERB turned the instance variables into HTML.</p>
<p class="muted">Try changing the route, the view, or the CSS and press Preview again.</p>
<p><a href="/">Back to the detector</a></p>`}},Oe={framework:"rails",title:"Reading List",description:"Routes, a controller, ERB views, a form, and a tiny in-memory Book model.",entry:"config/routes.rb",files:{"config/routes.rb":String.raw`Rails.application.routes.draw do
  root "books#index"
  resources :books
end`,"app/controllers/books_controller.rb":String.raw`class BooksController < ApplicationController
  def index
    @books = Book.order(:title)
    render :index
  end

  def show
    @book = Book.find(params[:id])
    render :show
  end

  def new
    @book = Book.new
    render :new
  end

  def create
    @book = Book.new(book_params)
    if @book.save
      redirect_to "/books/#{@book.id}"
    else
      render :new, status: :unprocessable_entity
    end
  end

  def edit
    @book = Book.find(params[:id])
    render :edit
  end

  def update
    @book = Book.find(params[:id])
    if @book.update(book_params)
      redirect_to "/books/#{@book.id}"
    else
      render :edit, status: :unprocessable_entity
    end
  end

  def destroy
    @book = Book.find(params[:id])
    @book.destroy
    redirect_to "/books"
  end

  private

  def book_params
    params.require(:book).permit(:title, :pages)
  end
end`,"app/views/layouts/application.html.erb":String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Reading List</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #eef4f1; color: #172923; }
    main { max-width: 680px; margin: 0 auto; background: #fff; border: 1px solid #c9d9d1; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #18392d16; }
    h1 { margin-top: 0; letter-spacing: -.04em; }
    a { color: #126a50; }
    ul { padding-left: 20px; line-height: 1.8; }
    li { margin: 8px 0; }
    form { display: grid; gap: 8px; max-width: 420px; }
    input { padding: 10px 12px; border: 1px solid #a9beb4; border-radius: 8px; font: inherit; }
    button { width: fit-content; padding: 10px 14px; border: 0; border-radius: 8px; background: #126a50; color: #fff; font-weight: 700; cursor: pointer; }
    .muted { color: #60746b; }
    nav { display: flex; gap: 14px; margin-bottom: 20px; }
  </style>
</head>
<body><main><nav><a href="/books">Books</a><a href="/books/new">Add a book</a></nav><%= yield %></main></body>
</html>`,"app/views/books/index.html.erb":String.raw`<h1>Reading list</h1>
<p class="muted"><%= @books.length %> books, sorted by title.</p>
<ul>
  <% @books.each do |book| %>
    <li><a href="/books/<%= book.id %>"><%= h book.title %></a> <span class="muted">— <%= book.pages %> pages</span></li>
  <% end %>
</ul>
<p><a href="/books/new">Add another book →</a></p>`,"app/views/books/show.html.erb":String.raw`<h1><%= h @book.title %></h1>
<p class="muted"><%= @book.pages %> pages</p>
<p><a href="/books/<%= @book.id %>/edit">Edit this book</a> · <a href="/books">← Back to the list</a></p>`,"app/views/books/edit.html.erb":String.raw`<h1>Edit <%= h @book.title %></h1>
<% if @book && @book.errors && !@book.errors.empty? %>
  <p class="error"><%= h @book.errors.join(", ") %></p>
<% end %>
<form method="post" action="/books/<%= @book.id %>">
  <input type="hidden" name="_method" value="patch">
  <label for="title">Title</label>
  <input id="title" name="book[title]" value="<%= h @book.title %>">
  <label for="pages">Pages</label>
  <input id="pages" name="book[pages]" value="<%= h @book.pages %>">
  <button type="submit">Save changes</button>
</form>
<form method="post" action="/books/<%= @book.id %>">
  <input type="hidden" name="_method" value="delete">
  <button type="submit" style="background:#8d3b35">Delete book</button>
</form>
<p><a href="/books/<%= @book.id %>">Cancel</a></p>`,"app/views/books/new.html.erb":String.raw`<h1>Add a book</h1>
<% if @book && @book.errors && !@book.errors.empty? %>
  <p class="error"><%= h @book.errors.join(", ") %></p>
<% end %>
<form method="post" action="/books">
  <label for="title">Title</label>
  <input id="title" name="book[title]" value="<%= h(@book&.title) %>">
  <label for="pages">Pages</label>
  <input id="pages" name="book[pages]" value="<%= h(@book&.pages) %>">
  <button type="submit">Create book</button>
</form>
<p><a href="/books">Cancel</a></p>`,"db/seeds.rb":String.raw`Book.create!(title: "The Pragmatic Programmer", pages: 352)
Book.create!(title: "Ruby Under a Microscope", pages: 320)
Book.create!(title: "Practical Object-Oriented Design", pages: 304)`}};function y(e="sinatra"){return String(e).toLowerCase()==="rails"?Oe:Ce}function j(e="sinatra"){let t=y(e);return Object.fromEntries(Object.entries(t.files).map(([o,a])=>[o,a]))}function le(e,t){return e==="rails"?D(t["config/routes.rb"]||"").map(o=>`${o.method} ${o.path} \u2192 ${o.controller}#${o.action}`):M(t["app.rb"]||"").map(o=>`${o.method} ${o.path}`)}function de(e,t="/"){let o=String(e||""),a=/<html[\s>]/i.test(o)?o:Re("Preview",o),n=`<script>
(() => {
  const currentPath = ${JSON.stringify(String(t||"/"))};
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || /^[a-z]+:/i.test(href)) return;
    event.preventDefault();
    parent.postMessage({ type: 'codefield:web-navigate', path: href }, '*');
  });
  document.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    const form = event.target;
    event.preventDefault();
    const data = [...new FormData(form).entries()];
    const override = data.find(([key]) => key === '_method')?.[1];
    const fields = data.filter(([key]) => key !== '_method');
    let method = (form.getAttribute('method') || 'GET').toUpperCase();
    if (method === 'POST' && override) method = String(override).toUpperCase();
    parent.postMessage({
      type: 'codefield:web-submit',
      method,
      path: form.getAttribute('action') || currentPath,
      data: fields
    }, '*');
  });
})();
<\/script>`;return/<\/body>/i.test(a)?a.replace(/<\/body>/i,`${n}</body>`):`${a}${n}`}var be=new URLSearchParams(location.search),ce=be.get("lesson"),Pe=be.get("framework"),Q=e=>`codefield.weblab.${e}.v1`,J=2,r={framework:Pe==="sinatra"?"sinatra":"rails",files:{},currentFile:"",books:null,deletedFiles:[],editor:null,path:"/",method:"GET",history:[],historyIndex:-1,busy:!1,saveTimers:{}},d=e=>document.querySelector(e),me=d("#preview-frame"),Z=d("#address"),E=d("#request-log"),ue=d("#preview-status"),I=d("#run-preview"),V=d("#app-editor"),N=d("#file-tabs"),R=d("#file-dialog"),Ae=d("#file-dialog-form"),je=d("#file-dialog-title"),Ne=d("#file-dialog-copy"),Le=d("#file-dialog-field"),k=d("#file-dialog-input"),qe=d("#file-dialog-help"),K=d("#file-dialog-error"),H=d("#file-dialog-submit"),pe=d("#flow-track"),fe=d("#flow-summary"),F="create";function ge(e,t=""){ue.textContent=e,ue.className="weblab-status"+(t?` is-${t}`:"")}function U(e){document.body.dataset.weblabTab=e;for(let t of document.querySelectorAll("[data-weblab-tab]"))t.setAttribute("aria-selected",String(t.dataset.weblabTab===e))}function W(e){r.busy=e,I.disabled=e,I.textContent=e?"Running\u2026":"\u25B6  Preview";for(let t of document.querySelectorAll("[data-framework], #reset-project"))t.disabled=e}function ye(e){try{let t=JSON.parse(localStorage.getItem(Q(e))||"null");if(!t||typeof t!="object"||!t.files||typeof t.files!="object"||!t.files["app.rb"]&&e==="sinatra"||!t.files["config/routes.rb"]&&e==="rails")return null;let o=Array.isArray(t.deletedFiles)?t.deletedFiles.filter(n=>typeof n=="string"):[];t.deletedFiles=o.filter(n=>!Object.hasOwn(t.files,n));for(let[n,i]of Object.entries(j(e)))!Object.hasOwn(t.files,n)&&!t.deletedFiles.includes(n)&&(t.files[n]=i);let a=t.files["app/views/books/edit.html.erb"];return(t.starterVersion||1)<J&&e==="rails"&&a?.includes(`onsubmit="return confirm('Delete this book?')"`)&&(t.files["app/views/books/edit.html.erb"]=a.replace(` onsubmit="return confirm('Delete this book?')"`,"")),t.starterVersion=J,t}catch{return null}}function C(e=r.framework,t=r.files,o=r.books,a=r.deletedFiles){clearTimeout(r.saveTimers[e]),r.saveTimers[e]=setTimeout(()=>{try{localStorage.setItem(Q(e),JSON.stringify({files:t,books:o,deletedFiles:a,starterVersion:J}))}catch{}},240)}function Be(e,t){let o=t==="rails"?["config/routes.rb","app/controllers/books_controller.rb"]:["app.rb"];return Object.keys(e).sort((a,n)=>{let i=o.indexOf(a),s=o.indexOf(n);if(i!==-1||s!==-1)return(i===-1?99:i)-(s===-1?99:s);let l=a.endsWith(".erb"),c=n.endsWith(".erb");return l!==c?l?-1:1:a.localeCompare(n)})}function De(e){return e.endsWith(".erb")?"erb":e.includes("routes")?"routes":"ruby"}function O(){N.replaceChildren();for(let a of Be(r.files,r.framework)){let n=document.createElement("button");n.type="button",n.className="weblab-tab",n.dataset.file=a,n.dataset.kind=De(a),n.setAttribute("role","tab"),n.setAttribute("aria-selected",String(a===r.currentFile));let i=document.createElement("i");i.className="file-dot",i.setAttribute("aria-hidden","true");let s=document.createElement("span");s.textContent=a.split("/").pop(),s.title=a,n.append(i,s),n.onclick=()=>te(a),N.append(n)}let e=document.createElement("button");e.type="button",e.className="weblab-tab weblab-tab-add",e.id="new-file",e.title="Add a file",e.setAttribute("aria-label","Add a file"),e.textContent="\uFF0B",e.onclick=Me,N.append(e);let t=document.createElement("button");t.type="button",t.className="weblab-tab weblab-tab-rename",t.title=r.currentFile===y(r.framework).entry?"The entry file cannot be renamed":"Rename the current file",t.setAttribute("aria-label","Rename the current file"),t.textContent="\u270E",t.disabled=r.currentFile===y(r.framework).entry,t.onclick=ze,N.append(t);let o=document.createElement("button");o.type="button",o.className="weblab-tab weblab-tab-remove",o.title="Delete the current file",o.setAttribute("aria-label","Delete the current file"),o.textContent="\u2212",o.disabled=r.currentFile===y(r.framework).entry||Object.keys(r.files).length<=1,o.onclick=He,N.append(o)}function Ie(e){return String(e||"").trim().replace(/^\.\//,"")}function Ue(e){if(!e)return"Enter a project path.";if(e.length>160)return"Keep the project path under 160 characters.";if(e.includes(".."))return"Project paths cannot contain \u201C..\u201D.";if(!/^[a-z0-9][a-z0-9_./-]*\.(?:rb|erb|html)$/i.test(e))return"Use a path ending in .rb, .erb, or .html.";if(r.framework==="sinatra"){if(e!=="app.rb"&&!e.startsWith("views/"))return"Sinatra files live at app.rb or under views/."}else if(!/^(?:app|config|db)\//.test(e))return"Rails files live under app/, config/, or db/.";return""}function Ge(e){if(!Object.hasOwn(r.files,e))return e;let t=e.lastIndexOf("."),o=e.slice(0,t),a=e.slice(t);for(let n=2;n<100;n+=1){let i=`${o}-${n}${a}`;if(!Object.hasOwn(r.files,i))return i}return e}function L(e=""){K.textContent=e,K.hidden=!e,k.setAttribute("aria-invalid",String(!!e))}function v(){R.open&&R.close()}function X(e){if(r.busy||!r.currentFile)return;let t=y(r.framework).entry;if(e==="rename"&&r.currentFile===t||e==="delete"&&(r.currentFile===t||Object.keys(r.files).length<=1))return;e==="create"&&r.editor&&(r.files[r.currentFile]=r.editor.getValue()),e==="rename"&&r.editor&&(r.files[r.currentFile]=r.editor.getValue()),F=e,L();let o=e==="delete",a=e==="rename";Le.hidden=o,k.disabled=o,k.required=!o,k.value=o?"":a?r.currentFile:Ge(r.framework==="rails"?"app/views/books/hello.html.erb":"views/hello.erb"),je.textContent=o?"Delete file":a?"Rename file":"New file",Ne.textContent=o?`Delete ${r.currentFile} from this browser project? This cannot be undone.`:a?"Move this file to a new path. Its contents stay with it; route strings that name the old file are not rewritten.":`Add a file to the ${r.framework==="rails"?"Rails":"Sinatra"} project.`,qe.textContent=r.framework==="rails"?"Use app/views/\u2026, app/controllers/\u2026, config/, or db/.":"Use app.rb or a path under views/, such as views/hello.erb.",H.textContent=o?"Delete file":a?"Rename file":"Create file",H.classList.toggle("is-danger",o),H.classList.toggle("is-primary",!o),R.showModal(),queueMicrotask(()=>{o?d("#file-dialog-cancel").focus():(k.focus(),k.select())})}function Me(){X("create")}function ze(){X("rename")}function He(){X("delete")}function We(e){r.deletedFiles=r.deletedFiles.filter(t=>t!==e),r.files[e]=e.endsWith(".erb")||e.endsWith(".html")?`<h1>New page</h1>
<p>Edit this view, then preview the route that renders it.</p>`:e.endsWith("routes.rb")?`Rails.application.routes.draw do
  # root "books#index"
end`:`# New Ruby file
`,C(),v(),te(e)}function Je(e){let t=r.currentFile;if(!t||!Object.hasOwn(r.files,t)||e===t){v();return}r.files[e]=r.files[t],delete r.files[t],r.deletedFiles=r.deletedFiles.filter(o=>o!==e),r.deletedFiles.includes(t)||r.deletedFiles.push(t),r.currentFile=e,C(),v(),O(),$(),P()}function Ve(){let e=r.currentFile,t=y(r.framework).entry;if(!e||e===t||Object.keys(r.files).length<=1){v();return}r.deletedFiles.includes(e)||r.deletedFiles.push(e),delete r.files[e],r.currentFile=r.files[t]?t:Object.keys(r.files)[0],C(),v(),O(),$(),P()}function $(){let e=le(r.framework,r.files);d("#route-count").textContent=`${e.length} ${e.length===1?"route":"routes"}`;let t=d("#route-list");t.replaceChildren();let o=x(r.path).path,n=e.map(s=>{let[l,c]=s.split(" ");return{route:s,method:l,path:c}}).some(s=>s.method===r.method&&s.path===o),i=(s,l)=>{let c=String(s).split("/"),p=String(l).split("/");return c.length===p.length&&c.every((u,f)=>u.startsWith(":")||u===p[f])};for(let s of e){let l=document.createElement("code");l.className="weblab-route",l.textContent=s;let[c,p]=s.split(" ");c===r.method&&(p===o||!n&&i(p,o))&&l.classList.add("is-match"),t.append(l)}}function ee(e,t){let o=String(e||"GET").toUpperCase(),a=x(t).path;if(r.framework==="rails"){let s=D(r.files["config/routes.rb"]||""),l=z(s,o,a);if(!l)return{verb:o,path:a,routeLabel:`No route for ${o} ${a}`,controller:"Not dispatched",viewLabel:"Not rendered",viewReady:!1,ok:!1};let c=l.route.controller||"books",p=l.route.action||"index",u=[`app/views/${c}/${p}.html.erb`,`app/views/${c}/${p}.erb`,`app/views/${c}/${p}.html`],f=u.find(b=>Object.hasOwn(r.files,b))||u[0];return{verb:o,path:a,routeLabel:`${l.route.method} ${l.route.path}`,controller:`${c}#${p}`,viewLabel:Object.hasOwn(r.files,f)?f:`Missing view: ${f}`,viewReady:Object.hasOwn(r.files,f),ok:!0}}let i=M(r.files["app.rb"]||"").find(s=>s.method===o&&G(s.path,a));return i?{verb:o,path:a,routeLabel:`${i.method} ${i.path}`,controller:"app.rb route block",viewLabel:"ERB template",viewReady:!0,ok:!0}:{verb:o,path:a,routeLabel:`No route for ${o} ${a}`,controller:"Not dispatched",viewLabel:"Not rendered",viewReady:!1,ok:!1}}function ke(e,t=null,o="done"){let a=[{key:"browser",label:"Browser",value:`${e.verb} ${e.path}`},{key:"route",label:"Route",value:e.routeLabel},{key:"controller",label:"Controller",value:e.controller},{key:"view",label:"View",value:e.viewLabel}];if(o==="running")return a.map((s,l)=>({...s,state:l===0?"done":l===1?"active":"idle"}));if(!t)return a.map(s=>({...s,state:"idle"}));let n=Number(t.status)<400,i=!!t.redirect;return a.map((s,l)=>l===0?{...s,state:"done"}:e.ok?l===1?{...s,state:"done"}:l===2?{...s,state:n?"done":"miss"}:{...s,value:i?`Redirect \u2192 ${t.redirect}`:s.value,state:i?"done":n?e.viewReady?"done":"miss":"skip"}:{...s,state:l===1?"miss":"skip"})}function we(e,t=null,o="done"){if(!pe)return;let a=ke(e,t,o);if(fe){let n=t?` \xB7 ${t.status}`:o==="running"?" \xB7 running":" \xB7 waiting";fe.textContent=`${e.verb} ${e.path}${n}`}for(let n of a){let i=pe.querySelector(`[data-stage="${n.key}"]`);if(!i)continue;i.dataset.state=n.state;let s=i.querySelector("small");s&&(s.textContent=n.value),n.state==="active"?i.setAttribute("aria-current","step"):i.removeAttribute("aria-current")}}function P(){r.editor?.destroy(),V.replaceChildren();let e=r.files[r.currentFile]??"";r.editor=ae(V,{ctrlEnter:"run",language:"ruby",surface:"popout",value:e,label:`Edit ${r.currentFile}`,autoIndent:!0,formatOnEnter:!0,onChange:t=>{r.files[r.currentFile]=t,C(),(r.currentFile==="app.rb"||r.currentFile==="config/routes.rb")&&$()}}),r.editor.focus?.()}function te(e){Object.hasOwn(r.files,e)&&(r.editor&&(r.files[r.currentFile]=r.editor.getValue()),r.currentFile=e,O(),P(),$())}function _e(){let e=y(r.framework);d("#project-title").textContent=e.title,d("#weblab-subtitle").textContent=e.description+" Everything executes in this browser.",d("#framework-badge").textContent=r.framework.toUpperCase();for(let o of document.querySelectorAll("[data-framework]"))o.setAttribute("aria-pressed",String(o.dataset.framework===r.framework));let t=r.framework==="sinatra"?"Sinatra routes, params, and ERB execute in Ruby WASM. This is a learning runtime, not a production server.":"A Rails-shaped route, controller, view, and in-memory model. This is a learning runtime, not a production server.";d("#editor-hint").textContent=t+" Press Preview to make a request."}function Ke(e){if(e===r.framework||r.busy)return;r.editor&&(r.files[r.currentFile]=r.editor.getValue()),C(r.framework,r.files,r.books,r.deletedFiles),r.framework=e;let t=ye(e);r.files=t?.files||j(e),r.books=t?.books||null,r.deletedFiles=Array.isArray(t?.deletedFiles)?t.deletedFiles:[],r.currentFile=r.files[y(e).entry]?y(e).entry:Object.keys(r.files)[0],r.path="/",r.method="GET",r.history=[],r.historyIndex=-1;try{let o=new URL(location.href);o.searchParams.set("framework",e),history.replaceState(null,"",o)}catch{}_e(),O(),$(),P(),w({path:"/",method:"GET",record:!0})}function x(e,t=r.path){let o=String(e||"").trim()||"/";try{let a=new URL(o,`http://preview.local${t.startsWith("/")?t:"/"+t}`),n={};for(let[i,s]of a.searchParams)n[i]=s;return{path:a.pathname,search:a.search,query:n}}catch{return{path:o.split("?")[0]||"/",search:o.includes("?")?"?"+o.split("?").slice(1).join("?"):"",query:{}}}}function Ye(e=[]){let t={};for(let[o,a]of e){let n=String(o).replace(/\]/g,"").split("[").filter(Boolean);if(!n.length)continue;let i=t;for(let s=0;s<n.length;s+=1){let l=n[s];s===n.length-1?i[l]=String(a):i=i[l]||={}}}return t}function Qe(e,t){let o=new URLSearchParams(t||{}).toString();return o?`${e}?${o}`:e}function Ze(e,t,o,a,n=0){let i=E.querySelector(".muted");i&&i.remove();let s=a||ee(e,t),l=document.createElement("article");l.className="log-entry";let c=document.createElement("div");c.className="log-row"+(o.status>=500||!o.status?" is-error":"");let p=document.createElement("strong");p.textContent=String(o.status||"ERR");let u=document.createElement("span");u.textContent=`${e} ${t} \xB7 ${s.routeLabel}`;let f=document.createElement("time");f.textContent=`${Math.max(1,Math.round(n||0))} ms`,c.append(p,u,f);let b=document.createElement("div");b.className="log-timeline";for(let m of ke(s,o)){let g=document.createElement("span");g.className="log-step",g.dataset.state=m.state,g.textContent=`${m.label}: ${m.value}`,g.title=g.textContent,b.append(g)}if(l.append(c,b),o.error){let m=document.createElement("div");m.className="log-detail",m.textContent=o.error,l.append(m)}for(E.append(l);E.children.length>18;)E.firstElementChild.remove();E.scrollTop=E.scrollHeight}async function Xe(e,t,o={}){let a=x(e),n=r.framework==="sinatra"?se({files:r.files,request:{method:t,path:a.path,query:a.query,body:o}}):ie({files:r.files,request:{method:t,path:a.path,query:a.query,body:o},books:r.books}),i=await oe("ruby",n);if(!i.ok)return{status:0,body:`<h1>Preview did not start</h1><pre>${Y(i.error||"Ruby could not run this app.")}</pre>`,error:i.error||"Ruby could not run this app."};let s=String(i.output||"").trim();try{return JSON.parse(s)}catch{return{status:0,body:`<h1>Preview output was not a response</h1><pre>${Y(s||i.error||"No output.")}</pre>`,error:s||i.error||"No preview output."}}}function Y(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function he(e,t,o,a=0){let n=ee(o,t),i=performance.now();me.srcdoc=de(e.body||"",t),Z.value=t;let s=a||Math.max(1,performance.now()-i);d("#preview-latency").textContent=`${Math.max(1,Math.round(s))}ms`,Ze(o,t,e,n,s),we(n,e);let l=Number(e.status);ge(l?String(l):"ERROR",l>=500||!l?"error":l>=400?"warning":""),e.books&&(r.books=e.books,C(r.framework,r.files,r.books)),(e.error||e.status>=400)&&U("preview")}async function w({path:e=r.path,method:t="GET",body:o={},record:a=!0,redirects:n=0,reveal:i=!1}={}){if(r.busy)return;let s=x(e),l=s.path+s.search;W(!0),ge("RUNNING","running"),we(ee(t,l),null,"running");let c=performance.now();try{let p=await Xe(l,t,o);if(he(p,l,t,performance.now()-c),p.redirect&&n<4){let u=x(p.redirect);W(!1),await w({path:u.path+u.search,method:"GET",record:a,redirects:n+1,reveal:i});return}if(r.path=l,r.method=t,a&&!p.redirect){let u=r.history[r.historyIndex];(!u||u.path!==l||u.method!==t)&&(r.history=r.history.slice(0,r.historyIndex+1),r.history.push({path:l,method:t,body:o}),r.historyIndex=r.history.length-1)}$(),re(),(p.error||p.status>=400||i)&&U("preview")}catch(p){he({status:0,body:`<h1>Preview error</h1><pre>${Y(p?.message||p)}</pre>`,error:String(p?.message||p)},l,t,performance.now()-c),U("preview")}finally{W(!1)}}function re(){d("#preview-back").disabled=r.historyIndex<=0}function et(){if(r.historyIndex<=0)return;r.historyIndex-=1;let e=r.history[r.historyIndex];w({path:e.path,method:e.method,body:e.body||{},record:!1}),re()}function tt(){if(r.busy)return;let e=y(r.framework);r.files=j(r.framework),r.books=null,r.deletedFiles=[],r.currentFile=e.entry,r.path="/",r.method="GET",r.history=[],r.historyIndex=-1,clearTimeout(r.saveTimers[r.framework]);try{localStorage.removeItem(Q(r.framework))}catch{}O(),$(),P(),w({path:"/",method:"GET",record:!0})}function rt(){let e=y(r.framework),t=ye(r.framework);if(r.files=t?.files||j(r.framework),r.books=t?.books||null,r.deletedFiles=Array.isArray(t?.deletedFiles)?t.deletedFiles:[],r.currentFile=r.files[e.entry]?e.entry:Object.keys(r.files)[0],r.path="/",r.method="GET",r.history=[{path:"/",method:"GET",body:{}}],r.historyIndex=0,document.body.dataset.weblabTab="code",ce){let o=d("#lesson-return");o.hidden=!1,o.href=`./learn.html?lesson=${encodeURIComponent(ce)}`}else d("#lesson-return").hidden=!0;_e(),O(),$(),P(),re(),w({path:"/",method:"GET",record:!1})}window.addEventListener("message",e=>{if(e.source!==me.contentWindow)return;let t=e.data||{};if(t.type==="codefield:web-navigate"){let o=x(t.path);w({path:o.path+o.search,method:"GET",record:!0,reveal:!0});return}if(t.type==="codefield:web-submit"){let o=x(t.path),a=String(t.method||"GET").toUpperCase(),n=Ye(t.data||[]);if(a==="GET"){let i=Object.fromEntries((t.data||[]).map(([s,l])=>[s,String(l)]));w({path:Qe(o.path,i),method:"GET",record:!0,reveal:!0})}else w({path:o.path+o.search,method:a,body:n,record:!0,reveal:!0})}});d("#address-form").addEventListener("submit",e=>{e.preventDefault();let t=x(Z.value);w({path:t.path+t.search,method:"GET",record:!0,reveal:!0})});I.addEventListener("click",()=>{let e=Z.value||r.path;w({path:x(e).path+x(e).search,method:"GET",record:!0,reveal:!0})});d("#preview-reload").addEventListener("click",()=>{w({path:r.path,method:r.method,record:!1})});d("#preview-back").addEventListener("click",et);d("#reset-project").addEventListener("click",()=>{tt()});d("#clear-log").addEventListener("click",()=>{E.replaceChildren(Object.assign(document.createElement("p"),{className:"muted",textContent:"Waiting for the next request."}))});for(let e of document.querySelectorAll("[data-framework]"))e.addEventListener("click",()=>Ke(e.dataset.framework));for(let e of document.querySelectorAll("[data-weblab-tab]"))e.addEventListener("click",()=>U(e.dataset.weblabTab));Ae.addEventListener("submit",e=>{if(e.preventDefault(),F==="delete"){Ve();return}let t=Ie(k.value),o=Ue(t);if(o){L(o),k.focus();return}if(F==="rename"&&t===r.currentFile){v();return}if(F==="rename"&&Object.hasOwn(r.files,t)){L("A file already exists at that path."),k.focus();return}if(F==="create"&&Object.hasOwn(r.files,t)){v(),te(t);return}F==="create"?We(t):Je(t)});d("#file-dialog-close").addEventListener("click",v);d("#file-dialog-cancel").addEventListener("click",v);k.addEventListener("input",()=>{K.hidden||L()});R.addEventListener("close",()=>{L(),k.value=""});R.addEventListener("click",e=>{e.target===R&&v()});V.addEventListener("keydown",e=>{(e.ctrlKey||e.metaKey)&&e.key==="Enter"&&(e.preventDefault(),I.click())});rt();
