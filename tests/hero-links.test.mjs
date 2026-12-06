import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('as três telas do hero são links nomeados e alcançáveis por teclado', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const telas = [...html.matchAll(/<a\b[^>]*class="tela tela-(?:esq|centro|dir)"[^>]*>/g)].map(([tag]) => tag);
  assert.equal(telas.length, 3);
  for (const [i, caseId] of ['cdl-balsas', 'rede-vidal', 'victor-oliveira'].entries()) {
    assert.match(telas[i], new RegExp(`href="#case-${caseId}"`));
    assert.doesNotMatch(telas[i], /tabindex="-1"|aria-hidden="true"/);
    assert.match(telas[i], /aria-label="Ver o trabalho: [^"]+"/);
  }
});
