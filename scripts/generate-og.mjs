import sharp from 'sharp';

const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const cases = [
  { slug: 'rede-vidal', cliente: 'Rede Vidal', categoria: 'INTELIGÊNCIA ARTIFICIAL', descricao: 'Um assistente de IA para a operação de uma rede de farmácias.' },
  { slug: 'cdl-balsas', cliente: 'CDL Balsas', categoria: 'PRESENÇA INSTITUCIONAL', descricao: 'Um site à altura de uma instituição empresarial.', screenshot: 'src/assets/trabalhos/cdl-balsas/home-desktop.png' },
  { slug: 'victor-oliveira', cliente: 'Victor Oliveira', categoria: 'POSICIONAMENTO DIGITAL', descricao: 'Cursos, consultoria e autoridade profissional numa experiência só.', screenshot: 'src/assets/trabalhos/victor-oliveira/home-desktop.png' },
];

const vidal = Buffer.from(`<svg width="520" height="330" xmlns="http://www.w3.org/2000/svg">
<rect width="520" height="330" rx="16" fill="#fbfbfa"/>
<rect x="24" y="22" width="112" height="32" rx="8" fill="#e5e7f2"/>
<text x="37" y="44" fill="#1630b8" font-family="sans-serif" font-size="16" font-weight="bold">Rede Vidal</text>
<text x="160" y="43" fill="#0b1a6e" font-family="sans-serif" font-size="21" font-weight="bold">LOJA CENTRO</text>
<text x="26" y="112" fill="#0b1a6e" font-family="sans-serif" font-size="40" font-weight="bold">R$ 59.850,00</text>
<text x="27" y="139" fill="#33407a" font-family="sans-serif" font-size="17">Meta realizada: 66,50%</text>
<rect x="24" y="157" width="472" height="12" rx="6" fill="#e6e6e4"/>
<rect x="24" y="157" width="314" height="12" rx="6" fill="#ef7418"/>
<rect x="24" y="190" width="472" height="33" rx="6" fill="#1630b8"/>
<text x="39" y="213" fill="#fff" font-family="sans-serif" font-size="17" font-weight="bold">Indicador</text>
<text x="338" y="213" fill="#fff" font-family="sans-serif" font-size="17" font-weight="bold">Valor</text>
<text x="39" y="256" fill="#0b1a6e" font-family="sans-serif" font-size="17">Meta do mês</text>
<text x="338" y="256" fill="#0b1a6e" font-family="sans-serif" font-size="17">R$ 90.000,00</text>
<path d="M24 270h472" stroke="#dfe0e6"/>
<text x="39" y="300" fill="#0b1a6e" font-family="sans-serif" font-size="17">Projeção</text>
<text x="338" y="300" fill="#0b1a6e" font-family="sans-serif" font-size="17">R$ 85.500,00</text>
</svg>`);

for (const item of cases) {
  const visual = item.screenshot
    ? await sharp(item.screenshot).resize(520, 330, { fit: 'cover', position: 'north' }).jpeg({ quality: 82 }).toBuffer()
    : await sharp(vidal).png().toBuffer();
  const overlay = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#0b0b0b"/>
  <text x="80" y="85" fill="#c9a96e" font-family="monospace" font-size="20" letter-spacing="3">TRABALHO · ${escape(item.categoria)}</text>
  <text x="80" y="285" fill="#f5f3ef" font-family="sans-serif" font-size="64" font-weight="bold" letter-spacing="-2">${escape(item.cliente)}</text>
  <path d="M80 472h1040" stroke="#4b4439"/>
  <text x="80" y="532" fill="#f5f3ef" font-family="sans-serif" font-size="25">${escape(item.descricao)}</text>
  <text x="977" y="590" fill="#c9a96e" font-family="sans-serif" font-size="25" font-weight="bold">jotavictor.</text>
  </svg>`);
  await sharp(overlay).composite([{ input: visual, left: 620, top: 125 }]).jpeg({ quality: 86 }).toFile(`public/og-${item.slug}.jpg`);
}
