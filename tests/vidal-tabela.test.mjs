import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('cartão de metas expõe tabela com título e cabeçalhos a leitor de tela', () => {
  const html = readFileSync('dist/trabalhos/rede-vidal/index.html', 'utf8');
  const abertura = html.match(/<div class="cartao-meta[^>]*>/)?.[0];
  assert.ok(abertura);
  assert.doesNotMatch(abertura, /role="img"/);
  const tabela = html.match(/<table[^>]*>[\s\S]*?<\/table>/)?.[0];
  assert.ok(tabela);
  assert.match(tabela, /<caption[^>]*>[^<]*Loja Centro[^<]*<\/caption>/i);
  assert.match(tabela, /<th scope="col"[^>]*>Indicador<\/th>/);
  assert.match(tabela, /<th scope="row"[^>]*>Meta do mês<\/th>/);
  assert.match(tabela, /<td[^>]*>R\$ 90\.000,00<\/td>/);
});
