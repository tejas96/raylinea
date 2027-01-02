// node fill.mjs <map.json> <facts.json> <out.pdf> : writes the values, prints each drawn box as JSON
import { PDFDocument, StandardFonts, rgb, PDFCheckBox, PDFRadioGroup, PDFTextField, PDFDropdown, PDFName, PDFDict } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
const [mapPath, factsPath, outPath] = process.argv.slice(2);
const ROOT = '/home/user/raylinea/.qa/papers/';
const map = JSON.parse(readFileSync(mapPath)); const facts = JSON.parse(readFileSync(factsPath));
const src = await PDFDocument.load(readFileSync(ROOT + map.file));
const out = await PDFDocument.create();
const isForm = map.kind === 'form fields';
let doc;
if (isForm) { doc = src; } else {
  doc = out; const ps = await out.copyPages(src, map.pages.map((p) => p - 1)); ps.forEach((p) => out.addPage(p));
}
const font = await doc.embedFont(StandardFonts.Helvetica);
const ink = rgb(0.05, 0.15, 0.55);
const drawn = []; const problems = [];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function shape(v, f) {
  if (v === undefined) return undefined; if (v === null) return null;
  if (typeof v === 'number') { const loc = { IN: 'en-IN', DE: 'de-DE', US: 'en-US' }[map.market]; v = f.unit === 'money' ? v.toLocaleString(loc) : map.market === 'DE' ? String(v).replace('.', ',') : String(v); }
  const s = f.words ? (f.words[String(v)] ?? String(v)) : Array.isArray(v) ? v.join(', ') : String(v); const fm = f.format;
  if (fm === 'UPPER') return s.toUpperCase();
  const iso = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
  if (iso) { const [, y, m, d] = iso;
    const t = fm ?? 'DD/MM/YYYY';
    return t.replace('MMMM', MONTHS[+m - 1]).replace('MMM', MONTHS[+m - 1].slice(0, 3)).replace('YYYY', y).replace(/YY/, y.slice(2)).replace('DD', d).replace(/\bMM\b/, m); }
  if (fm?.startsWith('line ')) return s.split('\n')[+fm.slice(5) - 1] ?? '';
  return s;
}
function wrap(t, size, w) { const rows = []; for (const para of t.split('\n')) { let row = ''; for (const word of para.split(' ')) { const n = row ? row + ' ' + word : word; if (font.widthOfTextAtSize(n, size) <= w || !row) row = n; else { rows.push(row); row = word; } } rows.push(row); } return rows; }
function place(f, text) {
  const page = doc.getPage(isForm ? f.page - 1 : map.pages.indexOf(f.page));
  const pad = f.pad ?? 1.5; const w = f.w - 2 * pad;
  let size = f.size ?? 9; let rows;
  for (;; size -= 0.25) {
    const lh = size * 1.15; const max = Math.max(1, Math.floor((f.h + 0.5) / lh));
    rows = max > 1 ? wrap(text, size, w) : [text.replace(/\n/g, ', ')];
    if (rows.length <= max && rows.every((r) => font.widthOfTextAtSize(r, size) <= w)) break;
    if (size <= 6) { problems.push(`${f.label}: does not fit at 6 pt (${text})`); break; }
  }
  const lh = size * 1.15; const block = rows.length * lh;
  let y = f.y + (f.h + block) / 2 - lh + size * 0.25;
  for (const r of rows) { const tw = font.widthOfTextAtSize(r, size);
    const x = f.align === 'center' ? f.x + (f.w - tw) / 2 : f.align === 'end' ? f.x + f.w - pad - tw : f.x + pad;
    page.drawText(r, { x, y, size, font, color: ink });
    drawn.push({ label: f.label, page: f.page, x0: x, x1: x + tw, y0: y - size * 0.2, y1: y + size * 0.72, text: r, size });
    y -= lh; }
}
const form = isForm ? doc.getForm() : null;
if (form) { try { if (form.hasXFA()) form.deleteXFA(); } catch {} }
const factOf = (f) => { if (f.text !== undefined) return f.text; const v = facts[f.fact]; if (f.row !== undefined) { if (!Array.isArray(v)) return undefined; const r = v[f.row - 1]; return r === undefined ? null : f.part ? r[f.part] ?? null : r; } return v; };
const ruleOk = (rule) => { if (!rule) return true;
  return rule.replace(/^show only if /, '').split(' or ').some((alt) => alt.split(' and ').every((c) => {
    let m = /^(\S+) is known$/.exec(c); if (m) return facts[m[1]] !== undefined && facts[m[1]] !== '';
    m = /^(\S+) (=|!=|<=|>=|<|>) (.+)$/.exec(c); if (!m) { problems.push('rule not read: ' + c); return false; }
    const a = facts[m[1]]; if (a === undefined) problems.push('no sample for ' + m[1]);
    const b = facts[m[3]] !== undefined ? String(facts[m[3]]) : m[3]; const n = Number(b);
    return m[2] === '=' ? String(a) === b : m[2] === '!=' ? String(a) !== b : m[2] === '<' ? a < n : m[2] === '>' ? a > n : m[2] === '<=' ? a <= n : a >= n; })); };
let n = 0; const crosses = [];
for (const f of map.fields) {
  if (!ruleOk(f.rule)) continue;
  if (f.kind === 'strike') { doc.getPage(isForm ? f.page - 1 : map.pages.indexOf(f.page)).drawLine({ start: { x: f.x, y: f.y + f.h * 0.45 }, end: { x: f.x + f.w, y: f.y + f.h * 0.45 }, thickness: 1, color: ink }); n++; continue; }
  if (f.kind === 'table') {
    const list = facts[f.fact]; if (!list) { problems.push('no sample for ' + f.fact); continue; }
    const rh = f.h / f.rows; const per = Math.ceil(f.rows);
    list.slice(0, per).forEach((row, i) => { for (const c of f.columns) { const t = shape(c.fact === '#' ? i + 1 : row[c.fact], c); if (t === undefined) continue;
      place({ label: f.label + '.' + c.fact, page: f.page, x: c.x, w: c.w, y: f.y + f.h - rh * (i + 1), h: rh, size: f.size, align: c.align, pad: f.pad }, t); } });
    n++; continue;
  }
  if (f.field) {
    if (f.kind === 'tick') { crosses.push(f); n++; continue; }
    const fld = form.getFieldMaybe(f.field) ?? form.getFieldMaybe('undefined.' + f.field); if (!fld) { problems.push('no field ' + f.field); continue; }
    if (fld instanceof PDFCheckBox) { if (f.kind === 'tick') fld.check(); n++; continue; }
    if (fld instanceof PDFRadioGroup) { const o = f.option ?? String(facts[f.fact]); if (!fld.getOptions().includes(o)) { problems.push(`radio ${f.field} has no ${o}: ${fld.getOptions()}`); continue; } fld.select(o); n++; continue; }
    const v = f.kind === 'tick' ? 'X' : shape(factOf(f), f); if (v === null) { n++; continue; } if (v === undefined) { problems.push('no sample for ' + f.fact); continue; }
    if (fld instanceof PDFDropdown) { fld.select(v); const r = fld.acroField.getWidgets()[0].getRectangle(); let z = f.size ?? 9; while (z > 5 && font.widthOfTextAtSize(v, z) > r.width - 6) z -= 0.25; if (z < (f.size ?? 9)) fld.setFontSize(z); n++; continue; }
    if (fld.getMaxLength?.() && v.length > fld.getMaxLength()) problems.push(`${f.field} takes ${fld.getMaxLength()} letters`);
    if (fld.isRichFormatted?.()) fld.disableRichFormatting();
    if (!fld.acroField.getDefaultAppearance()) fld.acroField.setDefaultAppearance('/Helv 0 Tf 0 g');
    fld.setText(v); if (f.size) fld.setFontSize(f.size);
    const r = fld.acroField.getWidgets()[0].getRectangle(); const s = f.size ?? 9; if (!fld.isMultiline() && font.widthOfTextAtSize(v, s) > r.width) { let z = s; while (z > 5 && font.widthOfTextAtSize(v, z) > r.width - 4) z -= 0.25; fld.setFontSize(z); if (z <= 5) problems.push(`${f.field}: too long`); }
    n++; continue;
  }
  const v = f.kind === 'tick' ? (f.mark ?? 'X') : shape(factOf(f), f);
  if (v === null) { n++; continue; } if (v === undefined) { problems.push('no sample for ' + f.fact); continue; }
  place(f, v); n++;
}
for (const s of [...(map.signers ?? []).map((s) => ({ ...s, t: 'sign: ' + s.who })), ...(map.seal ?? []).map((s) => ({ ...s, t: 'seal' }))]) {
  if (!process.env.BOXES) break;
  const page = doc.getPage(isForm ? s.page - 1 : map.pages.indexOf(s.page));
  page.drawRectangle({ x: s.x, y: s.y, width: s.w, height: s.h, borderColor: rgb(0.85, 0.2, 0.1), borderWidth: 0.6, borderDashArray: [3, 2] });
  page.drawText(s.t, { x: s.x + 2, y: s.y + 2, size: 6, font, color: rgb(0.85, 0.2, 0.1) });
  drawn.push({ label: s.t, page: s.page, x0: s.x, x1: s.x + s.w, y0: s.y, y1: s.y + s.h, text: '', box: true });
}
let result = doc;
if (isForm) {
  for (const x of form.getFields()) if (x.constructor.name === 'PDFSignature') { try { form.removeField(x); } catch (e) { problems.push('signature field stays: ' + x.getName()); } }
  form.updateFieldAppearances(font);
  const seen = new Set(); for (const x of form.getFields()) for (const w of x.acroField.getWidgets()) { const r = w.getRectangle(); const k = x.getName() + [r.x, r.y].map(Math.round) + (w.P()?.toString() ?? ''); if (seen.has(k)) w.setRectangle({ x: -2000, y: -2000, width: r.width, height: r.height }); else seen.add(k); }
  // some fields have no look at all, some boxes none for "off" (Netze BW): flatten() stops there, so give them an empty one
  const blank = () => doc.context.register(doc.context.formXObject([], { BBox: [0, 0, 1, 1] }));
  for (const x of form.getFields()) for (const w of x.acroField.getWidgets()) { let ap = w.dict.lookup(PDFName.of('AP')); if (!ap) { ap = doc.context.obj({}); w.dict.set(PDFName.of('AP'), ap); } const n = ap.lookup(PDFName.of('N')); if (!n) ap.set(PDFName.of('N'), blank()); else if (n instanceof PDFDict && !n.has(PDFName.of('Off'))) n.set(PDFName.of('Off'), blank()); }
  const remove = form.removeField.bind(form); form.removeField = (x) => { try { remove(x); } catch { orphan++; } };
  let orphan = 0; form.flatten(); if (orphan) problems.push(`(${orphan} fields could not be removed from the form list: the pages are cut out without their form)`);
  for (const p of doc.getPages()) p.node.delete(PDFName.of('Annots'));
  for (const f of crosses) { const p = doc.getPage(f.page - 1); const s = Math.min(f.w, f.h) * 0.72; const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    for (const k of [1, -1]) p.drawLine({ start: { x: cx - s / 2, y: cy - k * s / 2 }, end: { x: cx + s / 2, y: cy + k * s / 2 }, thickness: 1.1, color: ink }); }
  result = out; const ps = await out.copyPages(doc, map.pages.map((p) => p - 1)); ps.forEach((p) => out.addPage(p));
}
writeFileSync(outPath, await result.save());
console.log(JSON.stringify({ n, problems, drawn }));
