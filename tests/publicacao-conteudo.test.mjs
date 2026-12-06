import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';

test('itens invisíveis não aparecem na home, no sitemap nem em rota de case', () => {
  const trabalho = 'src/content/trabalhos/__teste-oculto.md';
  const produto = 'src/content/laboratorio/__teste-oculto.md';
  writeFileSync(trabalho, `---
ordem: 99
cliente: Trabalho oculto
categoria: Teste
chamada: Teste
resumo: Teste
selo: Teste
tags: [Teste]
ano: 2026
visual: vidal
visivel: false
---
`);
  writeFileSync(produto, `---
ordem: 99
nome: Produto oculto
resumo: Teste
url: https://example.com
urlRotulo: Exemplo
celular: ../../assets/laboratorio/catalogozap-celular.png
visivel: false
---
`);
  try {
    const build = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', timeout: 60000 });
    assert.equal(build.status, 0, `${build.stdout ?? ''}\n${build.stderr ?? ''}`);
    const home = readFileSync('dist/index.html', 'utf8');
    const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
    assert.equal(/Trabalho oculto|Produto oculto/.test(home), false, 'item invisível apareceu na home');
    assert.doesNotMatch(sitemap, /__teste-oculto/);
    assert.equal(existsSync('dist/trabalhos/__teste-oculto/index.html'), false);
  } finally {
    rmSync(trabalho, { force: true });
    rmSync(produto, { force: true });
  }
});
