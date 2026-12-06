import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';

const casos = [
  {
    nome: 'trabalho',
    arquivo: 'src/content/trabalhos/__teste-url-insegura.md',
    conteudo: `---
ordem: 99
cliente: Teste
categoria: Teste
chamada: Teste
resumo: Teste
selo: Teste
tags: [Teste]
ano: 2026
visual: vidal
url: 'javascript:alert(1)'
visivel: false
---
`,
  },
  {
    nome: 'produto do laboratório',
    arquivo: 'src/content/laboratorio/__teste-url-insegura.md',
    conteudo: `---
ordem: 99
nome: Teste
resumo: Teste
url: 'javascript:alert(1)'
urlRotulo: Teste
celular: ../../assets/laboratorio/catalogozap-celular.png
visivel: false
---
`,
  },
];

for (const { nome, arquivo, conteudo } of casos) {
  test(`build rejeita URL javascript em ${nome}`, () => {
    writeFileSync(arquivo, conteudo);
    try {
      const build = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', timeout: 60000 });
      const saida = `${build.stdout ?? ''}\n${build.stderr ?? ''}`;
      assert.notEqual(build.status, 0, `build aceitou URL javascript em ${nome}:\n${saida.slice(-800)}`);
      assert.match(saida, /URL deve usar HTTP ou HTTPS/i);
    } finally {
      rmSync(arquivo, { force: true });
    }
  });
}
