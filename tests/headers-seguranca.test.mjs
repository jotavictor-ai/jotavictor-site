import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('headers protegem todas as rotas e autorizam somente scripts gerados', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const global = config.headers.find((r) => r.source === '/(.*)');
  assert.ok(global, 'faltam headers globais');
  const headers = Object.fromEntries(global.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  for (const key of ['strict-transport-security', 'x-content-type-options', 'referrer-policy', 'x-frame-options', 'content-security-policy']) {
    assert.ok(headers[key], `falta ${key}`);
  }
  assert.equal(headers['x-content-type-options'], 'nosniff');
  const csp = headers['content-security-policy'];
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  const scripts = csp.match(/(?:^|; )script-src ([^;]+)/)?.[1];
  assert.ok(scripts);
  assert.doesNotMatch(scripts, /'unsafe-inline'|'unsafe-eval'/);
  for (const path of ['dist/index.html', 'dist/404.html', ...['rede-vidal', 'cdl-balsas', 'victor-oliveira'].map((s) => `dist/trabalhos/${s}/index.html`)]) {
    const html = readFileSync(path, 'utf8');
    for (const [, attrs, source] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/type="application\/ld\+json"/.test(attrs) || !source.trim()) continue;
      const hash = createHash('sha256').update(source).digest('base64');
      assert.ok(scripts.includes(`'sha256-${hash}'`), `CSP bloqueia script em ${path}`);
    }
  }
});
