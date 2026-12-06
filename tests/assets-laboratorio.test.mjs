import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

function fontes(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(dir, item.name);
    if (item.isDirectory()) return item.name === 'assets' ? [] : fontes(caminho);
    return /\.(?:astro|md|ts)$/.test(item.name) ? [readFileSync(caminho, 'utf8')] : [];
  });
}

test('capturas do laboratório em src são usadas por conteúdo ou componente', () => {
  const codigo = fontes('src').join('\n');
  const semUso = readdirSync('src/assets/laboratorio')
    .filter((nome) => /\.(?:png|webp|jpe?g)$/.test(nome) && !codigo.includes(nome));
  assert.deepEqual(semUso, []);
});
