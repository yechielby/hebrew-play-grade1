// מפיק את narration/lines.json: כל המשפטים שהמשחק מקריא.  node src/lines.js
const fs = require('fs'), path = require('path'), D = __dirname, r = f => fs.readFileSync(path.join(D, f), 'utf8');
const G = new Function(`const shuf = a => [...a];${r('pics.js')}${r('data.js')}${r('learn.js')};return allLines()`)();
const id = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
// בחוברת אין שווא באמצע מילה (אָכלָה). לקריינות משלימים אותו (אָכְלָה)
const full = t => t.replace(/[א-ת][֑-ׇ]*/g, (m, at) => {
  const next = t.slice(at + m.length)[0], letter = m[0]; if (m.length > 1 && /[ְ-ׇֻ]/.test(m.replace(/[ּׁׂ]/g, ''))) return m;
  if (!next || !/[א-ת]/.test(next) || 'אהוי'.includes(letter) || /[א-ת]/.test(next) && t.slice(at + m.length, at + m.length + 2) == 'וֹ' || t.slice(at + m.length, at + m.length + 2) == 'וּ') return m; return m + 'ְ'; });
const out = [], seen = {};
for (const [group, ls] of Object.entries(G)) for (const t of ls) { const k = id(t); if (seen[k] && seen[k] != t) throw Error('hash ' + t); if (seen[k]) continue; seen[k] = t; out.push({ id: k, group, text: t, speak: full(t).replace(/־/g, ' ') }); }
fs.mkdirSync(path.join(D, '../narration'), { recursive: true }); fs.writeFileSync(path.join(D, '../narration/lines.json'), JSON.stringify(out, null, 1));
const c = {}; out.forEach(o => c[o.group] = (c[o.group] || 0) + 1); console.log(out.length, out.reduce((a, o) => a + o.text.replace(/[֑-ׇ]/g, '').length, 0), c);
