import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { test } from 'node:test';

const dist = resolve('dist');
const ids = ['presenca', 'ia', 'sistemas'];
const probe = `<script>
addEventListener('load', () => {
  const raiz = document.querySelector('[data-abas]');
  const abas = [...raiz.querySelectorAll('.abas-lista button')];
  if (location.search === '?ativar-ia') abas[1].click();
  const visiveis = ids => ids.filter(id => {
    const painel = document.getElementById('painel-' + id);
    return !painel.hidden && getComputedStyle(painel).display !== 'none';
  });
  document.documentElement.dataset.s01Visible = visiveis(['presenca', 'ia', 'sistemas']).join(',');
  document.documentElement.dataset.s01Ready = String(raiz.classList.contains('abas-prontas'));
  document.documentElement.dataset.s01Selected = abas.map(aba => aba.getAttribute('aria-selected')).join(',');
  const zap = document.querySelector('[data-zap]');
  const estiloZap = getComputedStyle(zap);
  document.documentElement.dataset.s01Mobile = String(innerWidth < 900);
  document.documentElement.dataset.s01ZapVisible = String(estiloZap.display !== 'none' && estiloZap.opacity !== '0' && estiloZap.pointerEvents !== 'none');
});
</script>`;

async function navegador({ bloquearModulo = false, semJs = false, ativarIa = false } = {}) {
  const servidor = createServer((req, res) => {
    const caminho = resolve(dist, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!caminho.startsWith(dist + '/')) { res.writeHead(403).end(); return; }
    try {
      let corpo = readFileSync(caminho);
      if (caminho === join(dist, 'index.html')) {
        let html = corpo.toString();
        if (semJs) html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
        else if (bloquearModulo) html = html.replace(/<script type="module">[\s\S]*?<\/script>/, '');
        html = html.replace('</body>', `${probe}</body>`);
        corpo = Buffer.from(html);
      }
      const tipo = extname(caminho) === '.css' ? 'text/css' : extname(caminho) === '.html' ? 'text/html' : 'application/octet-stream';
      res.writeHead(200, { 'content-type': tipo }).end(corpo);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const perfil = mkdtempSync(join(tmpdir(), 's01-chrome-'));
  try {
    const url = `http://127.0.0.1:${servidor.address().port}/index.html${ativarIa ? '?ativar-ia' : ''}`;
    const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=375,812', `--user-data-dir=${perfil}`, '--dump-dom'];
    args.push(url);
    return await new Promise((ok, falha) => {
      const chrome = spawn('/usr/bin/google-chrome', args);
      let saida = '';
      let erro = '';
      const limite = setTimeout(() => chrome.kill(), 15000);
      chrome.stdout.on('data', (parte) => { saida += parte; });
      chrome.stderr.on('data', (parte) => { erro += parte; });
      chrome.on('error', falha);
      chrome.on('close', (codigo) => {
        clearTimeout(limite);
        if (codigo === 0) ok(saida);
        else falha(new Error(`Chrome saiu com ${codigo}: ${erro.slice(-500)}`));
      });
    });
  } finally {
    await new Promise((ok) => servidor.close(ok));
    rmSync(perfil, { recursive: true, force: true });
  }
}

function atributo(html, nome) {
  return html.match(new RegExp(`<html[^>]*data-s01-${nome}="([^"]*)"`))?.[1];
}

test('sem JavaScript, os três desafios são seções legíveis', async () => {
  const html = await navegador({ semJs: true });
  assert.ok(!/<html[^>]*class="js"/.test(html));
  for (const id of ids) {
    assert.ok(new RegExp(`<section[^>]*id="painel-${id}"[^>]*>`).test(html), `falta seção ${id}`);
    assert.ok(new RegExp(`<h3 id="titulo-${id}"`).test(html), `falta título ${id}`);
  }
  assert.ok(!/role="tabpanel"/.test(html));
  assert.ok(!/role="tablist"/.test(html));
  assert.equal(atributo(html, 'visible'), ids.join(','));
});

test('com módulo bloqueado após o inline, os três desafios ficam visíveis', async () => {
  const html = await navegador({ bloquearModulo: true });
  assert.match(html, /<html[^>]*class="js"/);
  assert.equal(atributo(html, 'ready'), 'false');
  assert.equal(atributo(html, 'visible'), ids.join(','));
});

test('com módulo bloqueado, o contato flutuante continua visível no celular', async () => {
  const html = await navegador({ bloquearModulo: true });
  assert.equal(atributo(html, 'mobile'), 'true');
  assert.equal(atributo(html, 'zap-visible'), 'true');
});

test('com módulo ativo, a segunda aba seleciona só o seu painel', async () => {
  const html = await navegador({ ativarIa: true });
  assert.equal(atributo(html, 'ready'), 'true');
  assert.equal(atributo(html, 'selected'), 'false,true,false');
  assert.equal(atributo(html, 'visible'), 'ia');
});
