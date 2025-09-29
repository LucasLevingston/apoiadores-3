// Polyfills para compatibilidade com Node.js modules no browser
import { Buffer } from 'buffer';

// Adicionar Buffer ao global
window.Buffer = Buffer;

// Polyfill para crypto se necessário
if (!window.crypto) {
  window.crypto = require('crypto-browserify');
}

export default {};