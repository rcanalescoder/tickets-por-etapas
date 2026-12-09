// node terminal.mjs <texto.txt> <orden> <titulo> <salida.html>
import { readFileSync, writeFileSync } from 'node:fs';
const [txt, orden, titulo, out] = process.argv.slice(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lineas = readFileSync(txt, 'utf8').replace(/\s+$/, '').split('\n').map((l) => {
  let h = esc(l);
  if (/^## /.test(l)) return `<span class="h">${h}</span>`;
  h = h.replace(/(EQ-[A-Z]+-[\w-]+|S-[\w-]+|PR-\d{4})/g, '<span class="id">$1</span>');
  h = h.replace(/\b(v?\d+\.\d+\.\d+|v\d+\.\d+)\b/g, '<span class="v">$1</span>');
  if (/^- /.test(l)) h = '<span class="b">•</span>' + h.slice(1);
  if (/^Qué hacer:/.test(l)) h = `<span class="q">${h}</span>`;
  if (/^Conocimiento agéntico:/.test(l)) h = `<span class="t">${h}</span>`;
  return h;
});
writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#0b1424;padding:40px;font:15.5px/1.55 Menlo,"SF Mono",monospace;color:#d5deec}
.v1{border-radius:12px;overflow:hidden;box-shadow:0 20px 60px #0008;border:1px solid #24324a;background:#0f1b2e}
.bar{background:#1a2740;padding:11px 16px;display:flex;align-items:center;gap:8px;color:#8fa3c2;font:600 13px -apple-system,sans-serif}
.bar i{width:12px;height:12px;border-radius:50%;display:inline-block}.bar span{margin-left:12px}
pre{margin:0;padding:22px 26px;white-space:pre-wrap;word-break:break-word}
.p{color:#7fd0a8}.o{color:#fff}.h{color:#f2a273;font-weight:700}.id{color:#8ec5ff}.v{color:#ffd479}.b{color:#f2a273}.q{color:#a9b8cf;font-style:italic}.t{color:#7fd0a8;font-weight:700}
</style><div class="v1"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${esc(titulo)}</span></div>
<pre><span class="p">jorge@tickets ~ %</span> <span class="o">${esc(orden)}</span>
${lineas.join('\n')}
</pre></div>`);
