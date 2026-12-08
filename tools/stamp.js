#!/usr/bin/env node
/* Stamp OMS.VERSION from js/config.js into module.json and every top-level HTML page:
   the omnishark-version meta tag and the ?v= cache-buster on local css and js links.
   Usage: node tools/stamp.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function readVersion() {
  const ctx = { globalThis: {} };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8'), ctx);
  return ctx.OMS.VERSION;
}

const version = readVersion();
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
let changed = 0;

for (const page of pages) {
  const file = path.join(ROOT, page);
  const before = fs.readFileSync(file, 'utf8');
  const after = before
    .replace(/(<meta name="omnishark-version" content=")[^"]*(")/, `$1${version}$2`)
    .replace(/((?:src|href)="(?:js|css|campaigns)\/[^"?]+)(?:\?v=[^"]*)?(")/g, `$1?v=${version}$2`);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed++;
  }
}

// The Foundry module's manifest carries the same version.
const manifest = path.join(ROOT, 'module.json');
if (fs.existsSync(manifest)) {
  const before = fs.readFileSync(manifest, 'utf8');
  const after = before.replace(/("version":\s*")[^"]*(")/, `$1${version}$2`);
  if (after !== before) { fs.writeFileSync(manifest, after); changed++; }
}

console.log(`stamp: v${version} on ${pages.length} pages and module.json (${changed} changed)`);
