import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { test } from 'node:test';

test('build rejeita trabalho com visual capturas sem imagem', () => {
  const arquivo = 'src/content/trabalhos/__teste-sem-capturas.md';
  writeFileSync(arquivo, `---
ordem: 99
cliente: Teste sem capturas
categoria: Teste
chamada: Teste
resumo: Teste
selo: Teste
tags: [Teste]
ano: 2026
visual: capturas
visivel: false
---
`);
  try {
    const build = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', timeout: 60000 });
    const saida = `${build.stdout ?? ''}\n${build.stderr ?? ''}`;
    assert.notEqual(build.status, 0, `build aceitou case vazio:\n${saida.slice(-800)}`);
    assert.match(saida, /capturas.*(?:desktop|celular)|(?:desktop|celular).*capturas/i);
  } finally {
    rmSync(arquivo, { force: true });
  }
});
