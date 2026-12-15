import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {tokenizeRuby} from '../src/languages/ruby.js';
import {tokenizePython} from '../src/languages/python.js';
import {tokenizeRust} from '../src/languages/rust.js';
import {tokenizeCpp} from '../src/languages/cpp.js';
import {tokenizeGo,tokenizeElixir} from '../src/languages/go-elixir.js';
import {CODE_LANGUAGES} from './code-languages.js';

export const languages = CODE_LANGUAGES;
export const tokenizers = {javascript:tokenizeJavaScript, ruby:tokenizeRuby, python:tokenizePython, rust:tokenizeRust, c:tokenizeCpp, cpp:tokenizeCpp, csharp:tokenizeCpp,java:tokenizeCpp,crystal:tokenizeRuby,go:tokenizeGo,elixir:tokenizeElixir};
