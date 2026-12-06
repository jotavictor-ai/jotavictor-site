import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const dist = resolve('dist');
const rodar = (root) => spawnSync('node', ['scripts/check-build.mjs', root], { encoding: 'utf8' });
function fixture(mudar) {
  const root = mkdtempSync(join(tmpdir(), 'w2-check-'));
  cpSync(dist, root, { recursive: true });
  const arquivo = join(root, 'index.html');
  writeFileSync(arquivo, mudar(readFileSync(arquivo, 'utf8')));
  return root;
}

test('build atual tem URLs, âncoras e metadados íntegros', () => {
  const r = rodar(dist);
  assert.equal(r.status, 0, (r.stdout ?? '') + (r.stderr ?? ''));
});

test('checagem rejeita âncora interna quebrada', () => {
  const root = fixture((html) => html.replace('</body>', '<a href="#ancora-inexistente">Teste</a></body>'));
  try {
    const r = rodar(root);
    assert.notEqual(r.status, 0);
    assert.match((r.stdout ?? '') + (r.stderr ?? ''), /âncora.*ancora-inexistente/i);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('checagem rejeita URL interna sem página', () => {
  const root = fixture((html) => html.replace('</body>', '<a href="/rota-inexistente/">Teste</a></body>'));
  try {
    const r = rodar(root);
    assert.notEqual(r.status, 0);
    assert.match((r.stdout ?? '') + (r.stderr ?? ''), /URL.*rota-inexistente/i);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('checagem rejeita página sem descrição', () => {
  const root = fixture((html) => html.replace(/<meta name="description"[^>]*>/, ''));
  try {
    const r = rodar(root);
    assert.notEqual(r.status, 0);
    assert.match((r.stdout ?? '') + (r.stderr ?? ''), /description/i);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('checagem rejeita fonte ausente referenciada pelo CSS gerado', () => {
  const root = fixture((html) => html);
  try {
    const nome = readdirSync(join(root, '_astro')).find((arquivo) => /^Base\..*\.css$/.test(arquivo));
    assert.ok(nome, 'CSS base ausente');
    const css = join(root, '_astro', nome);
    const original = readFileSync(css, 'utf8');
    const alterado = original.replace(/url\(\/_astro\/[^)]+\.woff2\)/, 'url(/_astro/fonte-inexistente.woff2)');
    assert.notEqual(alterado, original, 'fonte não encontrada no CSS');
    writeFileSync(css, alterado);
    const r = rodar(root);
    assert.notEqual(r.status, 0, 'checagem aceitou CSS com fonte ausente');
    assert.match((r.stdout ?? '') + (r.stderr ?? ''), /fonte-inexistente\.woff2/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('checagem rejeita link HTTP para o próprio domínio', () => {
  const root = fixture((html) => html.replace('</body>', '<a href="http://jotavictor.com/">Teste</a></body>'));
  try {
    const r = rodar(root);
    assert.notEqual(r.status, 0, 'checagem aceitou link HTTP para o próprio domínio');
    assert.match((r.stdout ?? '') + (r.stderr ?? ''), /http:\/\/jotavictor\.com\//);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
