// Language highlighters for editors. Only JavaScript stays in the boot graph;
// the rest load on first use (see src/languages/lazy-tokenizers.js).
export { lazyTokenizers as tokenizers, lazyPlaygroundTokenizers as playgroundTokenizers } from '../src/languages/lazy-tokenizers.js';
