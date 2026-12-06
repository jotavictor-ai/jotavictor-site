import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const origem = 'https://jotavictor.com';
const host = new URL(origem).host;
const erros = [];
let urls = 0;
let ancoras = 0;
const falha = (arquivo, mensagem) => erros.push(`${relative(root, arquivo)}: ${mensagem}`);
const atributo = (tag, chave) => tag.match(new RegExp(`\\b${chave}="([^"]*)"`))?.[1];
const tags = (html, nome) => [...html.matchAll(new RegExp(`<${nome}\\b[^>]*>`, 'g'))].map(([tag]) => tag);
const meta = (html, tipo, chave) => tags(html, 'meta').find((tag) => atributo(tag, tipo) === chave && atributo(tag, 'content')) &&
  atributo(tags(html, 'meta').find((tag) => atributo(tag, tipo) === chave), 'content');
const arquivoDeUrl = (url) => {
  const caminho = decodeURIComponent(url.pathname);
  if (caminho === '/404/') return join(root, '404.html');
  const nome = caminho.endsWith('/') ? `${caminho}index.html` : extname(caminho) ? caminho : `${caminho}/index.html`;
  return resolve(root, `.${nome}`);
};
const htmlFiles = [];
const cssFiles = [];
function percorrer(dir) {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entrada.name);
    if (entrada.isDirectory()) percorrer(path);
    else if (path.endsWith('.html')) htmlFiles.push(path);
    else if (path.endsWith('.css')) cssFiles.push(path);
  }
}
if (!existsSync(root)) { console.error(`build ausente: ${root}`); process.exit(1); }
percorrer(root);
if (!htmlFiles.length) { console.error('build sem HTML'); process.exit(1); }
const paginas = new Map(htmlFiles.map((file) => [file, readFileSync(file, 'utf8')]));
const ids = new Map([...paginas].map(([file, html]) => [file, [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])]));

function conferirUrl(arquivo, texto, base) {
  if (!texto || /^(?:mailto:|tel:)/.test(texto)) return;
  let url;
  try { url = new URL(texto.replaceAll('&amp;', '&'), base); }
  catch { falha(arquivo, `URL inválida: ${texto}`); return; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') { falha(arquivo, `URL com protocolo inválido: ${texto}`); return; }
  if (url.protocol === 'http:' && url.host === host) { falha(arquivo, `URL interna sem HTTPS: ${texto}`); return; }
  urls++;
  if (url.origin !== origem) return;
  const destino = arquivoDeUrl(url);
  if (!existsSync(destino)) { falha(arquivo, `URL interna sem arquivo: ${texto}`); return; }
  if (url.hash) {
    const id = decodeURIComponent(url.hash.slice(1));
    ancoras++;
    if (!ids.get(destino)?.includes(id)) falha(arquivo, `âncora sem destino: ${texto}`);
  }
}

for (const [arquivo, html] of paginas) {
  const caminho = relative(root, arquivo).replaceAll('\\', '/');
  const pagina = caminho === 'index.html' ? '/' : caminho === '404.html' ? '/404/' : `/${caminho.replace(/index\.html$/, '')}`;
  const base = `${origem}${pagina}`;
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = meta(html, 'name', 'description');
  const canonical = tags(html, 'link').find((tag) => atributo(tag, 'rel') === 'canonical');
  const canonicalUrl = canonical && atributo(canonical, 'href');
  if (!title) falha(arquivo, 'title ausente');
  if (!description || description.length > 160) falha(arquivo, 'meta description ausente ou longa');
  if (canonicalUrl !== base) falha(arquivo, `canonical divergente: ${canonicalUrl ?? 'ausente'}`);
  if (meta(html, 'property', 'og:title') !== title) falha(arquivo, 'og:title divergente');
  if (meta(html, 'property', 'og:description') !== description) falha(arquivo, 'og:description divergente');
  if (meta(html, 'property', 'og:url') !== base) falha(arquivo, 'og:url divergente');
  if (!meta(html, 'property', 'og:image')) falha(arquivo, 'og:image ausente');
  else conferirUrl(arquivo, meta(html, 'property', 'og:image'), base);
  if (meta(html, 'name', 'twitter:image') !== meta(html, 'property', 'og:image')) falha(arquivo, 'twitter:image divergente');
  const lista = ids.get(arquivo);
  if (new Set(lista).size !== lista.length) falha(arquivo, 'IDs duplicados');
  for (const tag of tags(html, 'a')) conferirUrl(arquivo, atributo(tag, 'href'), base);
  for (const tag of [...tags(html, 'img'), ...tags(html, 'script')]) conferirUrl(arquivo, atributo(tag, 'src'), base);
  for (const tag of [...tags(html, 'img'), ...tags(html, 'source')]) {
    const srcset = atributo(tag, 'srcset');
    if (srcset) for (const item of srcset.split(',')) conferirUrl(arquivo, item.trim().split(/\s+/)[0], base);
  }
  for (const tag of tags(html, 'link')) {
    if (atributo(tag, 'rel') !== 'canonical') conferirUrl(arquivo, atributo(tag, 'href'), base);
  }
  if (caminho === 'index.html') {
    for (const id of ['presenca', 'ia', 'sistemas']) {
      const painel = tags(html, 'section').find((tag) => atributo(tag, 'id') === `painel-${id}`);
      if (!painel || /\bhidden(?:\s|=|>)/.test(painel)) falha(arquivo, `fallback ausente: painel-${id}`);
    }
  }
}

for (const arquivo of cssFiles) {
  const base = new URL(`/${relative(root, arquivo).replaceAll('\\', '/')}`, origem);
  const css = readFileSync(arquivo, 'utf8');
  for (const [, duplas, simples, semAspas] of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/g)) {
    const url = (duplas ?? simples ?? semAspas).trim();
    if (url.startsWith('data:') || url.startsWith('#')) continue;
    conferirUrl(arquivo, url, base);
  }
}

const sitemap = join(root, 'sitemap.xml');
if (!existsSync(sitemap)) erros.push('sitemap.xml ausente');
else {
  const urlsSitemap = [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const esperadas = [...paginas.keys()].filter((f) => !f.endsWith('/404.html')).map((f) => {
    const caminho = relative(root, f).replaceAll('\\', '/');
    return origem + (caminho === 'index.html' ? '/' : `/${caminho.replace(/index\.html$/, '')}`);
  });
  for (const url of esperadas) if (!urlsSitemap.includes(url)) erros.push(`sitemap.xml: URL ausente: ${url}`);
  for (const url of urlsSitemap) if (!esperadas.includes(url)) erros.push(`sitemap.xml: URL extra: ${url}`);
}

if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`OK: ${htmlFiles.length} HTML, ${urls} URLs, ${ancoras} âncoras, metadados e fallback`);
