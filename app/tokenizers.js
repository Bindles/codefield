import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {tokenizeRuby} from '../src/languages/ruby.js';
import {tokenizePython} from '../src/languages/python.js';
import {tokenizeRust} from '../src/languages/rust.js';
import {tokenizeCpp} from '../src/languages/cpp.js';
import {tokenizeGo,tokenizeElixir} from '../src/languages/go-elixir.js';

export const tokenizers = {javascript:tokenizeJavaScript, ruby:tokenizeRuby, python:tokenizePython, rust:tokenizeRust, c:tokenizeCpp, cpp:tokenizeCpp, csharp:tokenizeCpp,java:tokenizeCpp,crystal:tokenizeRuby,go:tokenizeGo,elixir:tokenizeElixir};
// The Playground keeps the analysis graph off the boot path. Its Ruby
// highlighter uses the generic method colour until the lazy analysis graph is
// loaded, then refreshes once with typed colours. Other surfaces keep the
// tokenizer's own on-demand inference loader so their highlighting stays
// typed even when they never load the workspace analysis facade.
const quietRuby=value=>tokenizeRuby(value,{autoInfer:false});
export const playgroundTokenizers = {...tokenizers, ruby:quietRuby, crystal:quietRuby};
