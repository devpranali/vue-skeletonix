#!/usr/bin/env node
/**
 * Checks the README that npm shows:
 *   - every ```vue block compiles with Vue's SFC compiler (fragments are compiled as a template);
 *   - every ```ts / ```js block parses;
 *   - every documentation link points to the docs site, with an anchor that exists on that page
 *     when a docs build is reachable (pass its URL, e.g. http://localhost:4790).
 *
 *   node scripts/check-readme.mjs [docs base URL]
 */
import { readFileSync } from 'node:fs';
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc';
import { transformSync } from 'esbuild';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const docsBase = process.argv[2];
let failed = 0;
const fail = (msg) => {
  failed++;
  console.log(`FAIL ${msg}`);
};

// Code blocks.
const blocks = [...readme.matchAll(/```(\w+)\n([\s\S]*?)```/g)].map(([, lang, code]) => ({ lang, code }));
blocks.forEach(({ lang, code }, i) => {
  const name = `block ${i + 1} (${lang})`;
  try {
    if (lang === 'vue') {
      const source = /<template>|<script/.test(code) ? code : `<template>\n${code}\n</template>`;
      const { descriptor, errors } = parse(source, { filename: `${i}.vue` });
      if (errors.length) throw errors[0];
      if (descriptor.scriptSetup || descriptor.script) compileScript(descriptor, { id: String(i), inlineTemplate: true });
      else {
        const t = compileTemplate({ source: descriptor.template.content, filename: `${i}.vue`, id: String(i) });
        if (t.errors.length) throw new Error(String(t.errors[0]));
      }
    } else if (lang === 'ts' || lang === 'js') {
      transformSync(code, { loader: lang });
    }
  } catch (e) {
    fail(`${name}: ${String(e.message ?? e).split('\n')[0]}`);
  }
});
console.log(`${blocks.length} code blocks checked`);

// Links.
const DOCS = 'https://doc.react-skeletonix.devpranali.com';
const links = [...new Set([...readme.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]))];
const docLinks = links.filter((l) => l.startsWith(DOCS));
console.log(`${links.length} links, ${docLinks.length} to the docs site`);
const localAnchors = new Set([...readme.matchAll(/^#+ (.+)$/gm)].map(([, h]) => h.toLowerCase().replace(/[`()]/g, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-')));
for (const [, anchor] of readme.matchAll(/\]\(#([^)]+)\)/g)) {
  if (!localAnchors.has(anchor)) fail(`README anchor #${anchor} has no heading`);
}
if (docsBase) {
  const pages = new Map();
  for (const link of docLinks) {
    const [path, hash] = link.slice(DOCS.length).split('#');
    if (!pages.has(path)) {
      const res = await fetch(docsBase + (path || '/'));
      pages.set(path, res.ok ? await res.text() : null);
    }
    const html = pages.get(path);
    if (html === null) fail(`${link}: page not found`);
    else if (hash && !html.includes(`id="${hash}"`)) fail(`${link}: no element with id="${hash}"`);
  }
  console.log(`${docLinks.length} docs links checked against ${docsBase}`);
}

console.log(failed ? `\n${failed} problem(s)` : '\nREADME OK');
process.exit(failed ? 1 : 0);
