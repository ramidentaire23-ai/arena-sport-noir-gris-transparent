'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'public');

// Keep coloris.html synchronized with index.html in this dedicated 3-coloris storefront
fs.copyFileSync(path.join(root, 'index.html'), path.join(root, 'coloris.html'));

fs.mkdirSync(out, { recursive: true });
for (const file of ['index.html', 'coloris.html', '2-coloris.html', 'merci.html']) {
  fs.copyFileSync(path.join(root, file), path.join(out, file));
}
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
console.log('Public allowlist built: pages and assets only.');
