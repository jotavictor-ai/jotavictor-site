import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';

const cases = [
  ['rede-vidal', 'Rede Vidal', 'Um assistente de IA para a operação de uma rede de farmácias.'],
  ['cdl-balsas', 'CDL Balsas', 'Um site à altura de uma instituição empresarial.'],
  ['victor-oliveira', 'Victor Oliveira', 'Cursos, consultoria e autoridade profissional numa experiência só.'],
];

test('cada case tem descrição curta, OG própria e entrega factual em JSON-LD', async () => {
  for (const [slug, cliente, descricao] of cases) {
    const html = readFileSync(`dist/trabalhos/${slug}/index.html`, 'utf8');
    const metaDescricao = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.equal(metaDescricao, descricao);
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    assert.equal(og, `https://jotavictor.com/og-${slug}.jpg`);
    const image = await sharp(`public/og-${slug}.jpg`).metadata();
    assert.equal(image.width, 1200);
    assert.equal(image.height, 630);
    const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(raw, `JSON-LD de ${slug}`);
    const data = JSON.parse(raw);
    assert.equal(data['@type'], 'CreativeWork');
    assert.equal(data.name, cliente);
    assert.equal(data.dateCreated, '2026');
    assert.equal(data.creator['@id'], 'https://jotavictor.com/#joao');
  }
});
