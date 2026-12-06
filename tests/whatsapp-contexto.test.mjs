import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const casos = [
  ['presenca', 'Presença digital'],
  ['ia', 'Inteligência artificial'],
  ['sistemas', 'Sistemas sob medida'],
];

test('cada desafio tem mensagem de WhatsApp com a opção escolhida', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  for (const [id, opcao] of casos) {
    const painel = html.match(new RegExp(`<section class="painel" id="painel-${id}"[\\s\\S]*?<\\/section>`))?.[0];
    assert.ok(painel, `painel ${id}`);
    const href = painel.match(/href="(https:\/\/wa\.me\/[^"]+)"/)?.[1];
    assert.ok(href, `CTA do painel ${id}`);
    assert.match(decodeURIComponent(href), new RegExp(opcao));
    assert.match(painel, /Contar meu desafio no WhatsApp/);
  }
});

test('cada case oferece contato com o nome do projeto na mensagem', () => {
  for (const [slug, cliente] of [
    ['rede-vidal', 'Rede Vidal'],
    ['cdl-balsas', 'CDL Balsas'],
    ['victor-oliveira', 'Victor Oliveira'],
  ]) {
    const html = readFileSync(`dist/trabalhos/${slug}/index.html`, 'utf8');
    const corpo = html.match(/<article class="pagina-case"[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert.ok(corpo);
    const href = corpo.match(/href="(https:\/\/wa\.me\/[^"]+)"/)?.[1];
    assert.ok(href, `CTA do case ${slug}`);
    assert.match(decodeURIComponent(href), new RegExp(cliente));
  }
});

test('todos os links de WhatsApp usam o número aprovado', () => {
  const paginas = ['dist/index.html', 'dist/404.html', ...[
    'rede-vidal', 'cdl-balsas', 'victor-oliveira',
  ].map((slug) => `dist/trabalhos/${slug}/index.html`)];
  for (const pagina of paginas) {
    const html = readFileSync(pagina, 'utf8');
    const links = [...html.matchAll(/href="(https:\/\/wa\.me\/[^\"]+)"/g)].map((m) => m[1]);
    assert.ok(links.length > 0, `sem contato em ${pagina}`);
    for (const href of links) {
      const url = new URL(href.replaceAll('&amp;', '&'));
      assert.equal(url.pathname, '/5584996887483', `número incorreto em ${pagina}`);
      assert.ok(url.searchParams.get('text'), `mensagem vazia em ${pagina}`);
    }
  }
});
