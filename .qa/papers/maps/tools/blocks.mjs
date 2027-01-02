import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'; import { readFileSync, writeFileSync } from 'node:fs';
const [mp, fp, op] = process.argv.slice(2); const map = JSON.parse(readFileSync(mp)); const facts = JSON.parse(readFileSync(fp));
const doc = await PDFDocument.create(); const F = await doc.embedFont(StandardFonts.TimesRoman), FB = await doc.embedFont(StandardFonts.TimesRomanBold);
const black = rgb(0, 0, 0), ink = rgb(.05, .15, .55), red = rgb(.8, .1, .1); const S = 10.5, L = 14.2, X0 = 64, X1 = 531; let page, y; const np = () => { page = doc.addPage([595.28, 841.89]); y = 780; }; np();
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const val = (k) => { const [n, fm] = k.split('|'); const v = facts[n]; if (v === undefined || v === '') return null; if (!fm) return String(v); const [Y, M, D] = String(v).split('-'); return fm === 'D' ? String(+D) : fm === 'MMMM' ? MONTHS[+M - 1] : Y; };
const miss = new Set();
const toks = (t) => t.split(/(\{\{[^}]+\}\})/).flatMap((p) => { const m = /^\{\{(.+)\}\}$/.exec(p); if (!m) return p.split(/(\s+)/).filter(Boolean).map((s) => ({ s, c: black })); const v = val(m[1]); if (v === null) { miss.add(m[1]); return [{ s: '______________', c: black }]; } return v.split(/(\s+)/).filter(Boolean).map((s) => ({ s, c: ink })); });
function para(t, { x = X0, w = X1 - x, font = F, size = S, center = false } = {}) { const rows = [[]]; let cw = 0; for (const k of toks(t)) { const kw = font.widthOfTextAtSize(k.s, size); if (/^\s+$/.test(k.s) && !rows.at(-1).length) continue; if (cw + kw > w && !/^\s+$/.test(k.s) && !/^[,.;:)]/.test(k.s)) { rows.push([]); cw = 0; } rows.at(-1).push({ ...k, kw }); cw += kw; }
  for (const r of rows) { if (y < 60) np(); let cx = center ? x + (w - r.reduce((a, k) => a + k.kw, 0)) / 2 : x; for (const k of r) { page.drawText(k.s, { x: cx, y, size, font, color: k.c }); cx += k.kw; } y -= L; } }
for (const b of map.blocks) {
  if (b.type === 'title') { para(b.text, { font: FB, size: 14, center: true }); y -= 8; }
  else if (b.type === 'center') { para(b.text, { font: FB, center: true }); y -= 4; }
  else if (b.type === 'heading') { if (y < 100) np(); y -= 4; page.drawText(b.no + '.', { x: X0, y, size: S, font: FB }); para(b.text, { x: X0 + 30, font: FB }); y -= 2; }
  else if (b.type === 'clause' || b.type === 'item') { if (y < 60) np(); const x = X0 + (b.type === 'item' ? 30 : 0); page.drawText(b.type === 'item' ? `(${b.no})` : b.no + '.', { x, y, size: S, font: F }); para(b.text, { x: x + (b.type === 'item' ? 24 : 30) }); y -= 3; }
  else if (b.type === 'signatures') { if (y < 150) np(); const w = (X1 - X0) / b.columns.length; const top = y - 34; let low = top; b.columns.forEach((c, i) => { const x = X0 + i * w; page.drawRectangle({ x, y: top + 4, width: w - 30, height: 30, borderColor: red, borderWidth: .7, borderDashArray: [3, 2] }); page.drawText('sign: ' + c.who, { x: x + 2, y: top + 7, size: 5, font: F, color: red }); y = top - 10; para(c.text, { x, w: w - 20 }); for (const l of c.lines ?? []) para(l, { x, w: w - 20 }); low = Math.min(low, y); }); y = low - 10; }
  else { para(b.text); y -= 5; }
}
writeFileSync(op, await doc.save()); console.log(map.paper, doc.getPageCount(), 'pages; empty:', [...miss].join(', '));
