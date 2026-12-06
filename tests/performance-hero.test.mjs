import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('capturas abaixo da dobra não competem com recurso inicial do hero', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const retrato = html.match(/<img[^>]*alt="João Victor, de camisa preta, sentado à mesa\."[^>]*>/)?.[0];
  assert.ok(retrato);
  assert.match(retrato, /loading="eager"/);
  assert.match(retrato, /fetchpriority="high"/);
  const palco = html.match(/<div class="palco"[^>]*>([\s\S]*?)<p class="wrap hero-legenda/)?.[1];
  assert.ok(palco);
  const capturas = [...palco.matchAll(/<img[^>]*>/g)].map(([tag]) => tag);
  assert.equal(capturas.length, 2);
  for (const img of capturas) {
    assert.match(img, /loading="lazy"/);
    assert.match(img, /fetchpriority="low"/);
    assert.match(img, /\bwidth="\d+"/);
    assert.match(img, /\bheight="\d+"/);
  }
});
