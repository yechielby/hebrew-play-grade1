// ---------- מצב שמור ----------
const $ = s => document.querySelector(s), app = $('#app');
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEY = 'ring-journey-1';
const FRESH = () => ({ gems: 0, total: 0, stars: {}, own: [], pos: {}, best: 0, exam: 0, name: '', mute: false, miss: {}, rv: 2 });
// מיקומים (באחוזים) מהחדר הקטן, 400×380, עוברים לחדר הגדול, 400×540: מה שעל המיטה, השטיח והחלון נשאר עליהם
const grow = ([x, y]) => { const u = y * 3.8; return [x, (u >= 150 ? u + 130 : x > 53 ? (u < 115 ? 90 : 185) : u + 20) / 5.4]; };
// ממזג שמירה (גם מגרסה ישנה) לתוך מצב תקין, ומתעלם מערכים פגומים
function mend(o) {
  const f = FRESH(); if (!o || typeof o != 'object') return f; const n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, obj = v => v && typeof v == 'object' && !Array.isArray(v) ? v : {};
  for (const k of ['gems', 'total', 'best', 'exam']) f[k] = n(o[k]);
  for (const s of ST) { const v = Math.min(3, n(obj(o.stars)[s.id])); if (v) f.stars[s.id] = v; }
  f.own = ITEMS.map(i => i[0]).filter(i => Array.isArray(o.own) && o.own.includes(i));
  for (const i of f.own) { const v = obj(o.pos)[i]; if (Array.isArray(v) && v.length == 2 && v.every(Number.isFinite)) f.pos[i] = o.rv >= 2 ? v : grow(v); }
  for (const [k, v] of Object.entries(obj(o.miss)).slice(0, 200)) if (n(v)) f.miss[k] = n(v);
  f.name = String(o.name || '').slice(0, 20); f.mute = !!o.mute; return f;
}
let st = FRESH(), saved = true;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
st = mend(read(KEY) || read(KEY + '-copy')); // אם השמירה הראשית נפגמה, חוזרים לעותק
const save = () => { try { const s = JSON.stringify(st); localStorage.setItem(KEY, s); localStorage.setItem(KEY + '-copy', s); saved = localStorage.getItem(KEY) == s; } catch (e) { saved = false; } };
save(); try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {} // מבקשים מהדפדפן לא למחוק
// קוד גיבוי: להעברת ההתקדמות לדפדפן או למכשיר אחר
const encode = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(st))));
const unpack = c => { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s/g, '')), x => x.charCodeAt(0)))); if (!o || !Number.isFinite(o.gems) || !o.stars) throw 0; return mend(o); };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- צלילים ודיבור ----------
let ac; const tone = (f, t = 0, d = .14, type = 'triangle', v = .16) => {
  if (st.mute) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state == 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } catch (e) {}
};
const ding = () => { tone(660); tone(990, .1, .25); }, bonk = () => tone(200, 0, .2, 'sine', .2), tap = () => tone(520, 0, .06), fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .3));
// הקראה מקבצי קול: audio/<קבוצה>.js נטען כשצריך. VOICE (נוצר ב-build) אומר איזו הקלטה נמצאת בכל קבוצה
const VO = window.VO = window.VO || {}, inPack = {}, packs = {}, player = new Audio();
for (const g in VOICE) for (const i of VOICE[g].split(' ')) inPack[i] = g;
const lineId = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
const pack = g => packs[g] ||= new Promise(ok => {
  if (VO[VOICE[g].split(' ')[0]]) return ok(); const s = document.createElement('script'); s.src = `audio/${g}.js?${VOICE_V}`; s.onload = ok;
  s.onerror = () => { s.remove(); delete packs[g]; ok(); }; document.head.append(s); // נכשל (אין רשת)? ננסה שוב בפעם הבאה
});
let turn = 0; const hush = () => { turn++; player.pause(); };
const clip = i => new Promise(r => { player.onended = player.onerror = r; player.src = 'data:audio/mpeg;base64,' + VO[i]; player.play().catch(r); });
async function say(text, auto) {
  if (st.mute && auto) return; hush(); const me = turn;
  for (const t of [text].flat()) { const i = lineId(t); if (!inPack[i]) { console.warn('אין הקלטה: ' + t); continue; } if (!VO[i]) await pack(inPack[i]); if (me != turn) return; if (VO[i]) await clip(i); if (me != turn) return; }
}
// הנגיעה הראשונה "פותחת" את הנגן, כדי שהקראה אוטומטית תעבוד גם באייפון
addEventListener('pointerup', () => { if (player.src) return; player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; player.play().catch(() => {}); }, { once: true, capture: true });
// טוענים הכול ברקע, כדי שההקראה תעבוד גם כשהרשת נופלת בדרך
setTimeout(async () => { for (const g in VOICE) await pack(g); }, 2500);
const SPK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>`;
const spk = t => `<button class="spk" data-say="${esc(t)}" aria-label="הַקְשִׁיבִי">${SPK}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); });

// ---------- חגיגות ----------
function confetti(n = 40) {
  if (calm) return; const c = document.createElement('div'); c.className = 'confetti';
  c.innerHTML = Array.from({ length: n }, () => `<i style="left:${Math.random() * 100}%;background:${['#ffd23f', '#ff5a5f', '#12a5a8', '#fff', '#ff8fb8'][Math.random() * 5 | 0]};animation-delay:${Math.random() * .5}s;animation-duration:${1.4 + Math.random()}s"></i>`).join('');
  document.body.append(c); setTimeout(() => c.remove(), 3200);
}
function addGems(n) { st.gems += n; st.total += n; save(); const g = $('#gems'); if (g) { g.textContent = st.gems; g.parentElement.classList.remove('pop'); void g.offsetWidth; g.parentElement.classList.add('pop'); } }
const starRow = n => [1, 2, 3].map(i => `<svg class="st ${i <= n ? '' : 'off'}" viewBox="0 0 100 100" aria-hidden="true">${S.star}</svg>`).join('');
const gemChip = () => `<span class="gems" aria-label="יהלומים">${P('diamond')}<b id="gems">${st.gems}</b></span>`;
const BULB = P('bulb');
const X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg>`;
let clock = 0, gen = 0; // gen: מבטל טיימרים של מסך קודם
const later = (f, ms) => { const g = gen; setTimeout(() => g == gen && f(), ms); };
function screen(cls, html) { gen++; document.querySelector('.sheet')?.remove(); hush(); clearInterval(clock); app.className = cls; app.innerHTML = html; scrollTo(0, 0); }

// ---------- מפה ----------
const doneCount = () => ST.filter(s => !s.exam && st.stars[s.id]).length, NEED = 6;
function home() {
  const H = 138, top = 70, W = 400, X4 = [285, 150, 95, 230], pt = ST.map((s, i) => [X4[i % 4], top + i * H]);
  const h = top + ST.length * H + 20; let d = `M${pt[0]}`; for (let i = 1; i < pt.length; i++) { const [a, b] = pt[i - 1], [c, e] = pt[i]; d += `C${a} ${b + H / 2} ${c} ${e - H / 2} ${c} ${e}`; }
  const next = ST.findIndex(s => !st.stars[s.id] && !(s.exam && doneCount() < NEED));
  const deco = [['boat', 40, 0, 74], ['starfish', 318, 2, 42], ['shell', 26, 4, 40], ['ball', 322, 5, 50], ['fish', 0, 0, 0], ['boat', 316, 9.300, 70], ['starfish', 20, 8.500, 44], ['shell', 330, 12.700, 42], ['ball', 24, 12, 48]].filter(x => x[3]);
  const waves = Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 137) % 380} ${30 + i * h / 34}q8-8 16 0t16 0" stroke="#fff" opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('');
  screen('home', `
  <header class="hero"><svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35c"/><stop offset="1" stop-color="#ffe3a3"/></linearGradient></defs>
    <rect x="-400" width="1200" height="210" fill="url(#sky)"/><circle cx="318" cy="92" r="34" fill="#fff4c9"/><path d="M-400 120h1200v90H-400z" fill="#3fc1c0"/><path d="M290 132h56M300 144h36M282 156h72" stroke="#fff4c9" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <path d="M-400 138c300-20 380-26 470-4 40 10 90 30 130 76H-400z" fill="#f6d28a"/><g transform="translate(-6 52)"><rect x="14" y="10" width="74" height="86" rx="4" fill="#fff"/><path d="M70 10h18v86H70z" fill="#e6e0f0"/><path d="M10 6h82v8H10z" fill="#ff5a5f"/><g fill="#5cc4e8">${[22, 40, 58].map(x => [22, 40, 58].map(y => `<rect x="${x}" y="${y}" width="10" height="11" rx="2"/>`).join('')).join('')}</g><path d="M42 96V80a8 8 0 0 1 16 0v16z" fill="#8b5530"/></g>
    <g transform="translate(98 74)"><path d="M14 72c-2-28 2-44 8-60" stroke="#8b5530" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 12C8-4-10 4-14 14 0 8 12 10 22 12zM22 12C36-4 54 4 58 14 44 8 32 10 22 12zM22 12C10 14 0 24 0 36c6-12 14-18 22-24zM22 12c14 2 22 12 22 24-6-12-14-18-22-24z" fill="#3f9b3c"/></g>
    <g class="girl" transform="translate(138 74) scale(1.360)">${S.happy}</g><g transform="translate(262 146) scale(.62)"><path d="M36 16V4h28v12" fill="none" stroke="#7c2f3c" stroke-width="7"/><rect x="8" y="16" width="84" height="66" rx="10" fill="#ff5a5f"/><path d="M70 16h12a10 10 0 0 1 10 10v46a10 10 0 0 1-10 10H70z" fill="#d93f4c"/><path d="M26 16v66M74 16v66" stroke="#ffd23f" stroke-width="6"/><circle cx="24" cy="88" r="6" fill="#333"/><circle cx="76" cy="88" r="6" fill="#333"/></g>
  </svg><div class="bar">${gemChip()}<span class="end2"><button id="how" class="round q" aria-label="אֵיךְ מְשַׂחֲקִים?">?</button><button id="mute" class="round" aria-label="צליל" aria-pressed="${!st.mute}">${SPK}</button></span></div><h1>מַסַּע הַטַּבַּעַת</h1></header>
  <main class="map"><div class="land"><svg class="path" viewBox="0 0 ${W} ${h}" aria-hidden="true">${waves}<path d="${d}" fill="none" stroke="#bff0ea" stroke-width="158" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f6d28a" stroke-width="134" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 17"/>${deco.map(([k, x, i, z]) => `<g transform="translate(${x} ${top + i * H - 10}) scale(${z / 100})">${S[k]}</g>`).join('')}</svg>
  ${ST.map((s, i) => { const lock = s.exam && doneCount() < NEED, n = st.stars[s.id] || 0; return `<button class="stop ${i == next ? 'next' : ''} ${lock ? 'lock' : ''} ${n ? 'done' : ''}" data-i="${i}" style="left:${pt[i][0] / W * 100}%;top:${pt[i][1] / h * 100}%"><span class="disc">${P(s.pic)}</span><b>${s.n}</b><span class="stars">${lock ? `עוֹד ${NEED - doneCount()} תַּחֲנוֹת` : starRow(n)}</span></button>`; }).join('')}</div>
  <p class="foot"><button id="parents">להורים: התקדמות ומילים לחזרה</button></p></main>
  <nav class="dock"><button id="sprint" class="big coral">${P('sun')}<span>מֵרוֹץ דַּקָּה</span></button><button id="room" class="big teal">${P('bear')}<span>הַחֶדֶר שֶׁלִּי</span></button></nav>`);
  app.querySelectorAll('.stop').forEach(b => b.onclick = () => { tap(); const s = ST[b.dataset.i]; if (b.classList.contains('lock')) { say(U.locked); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); } else play(s); });
  $('#how').onclick = () => { tap(); help(); }; $('#sprint').onclick = sprint; $('#room').onclick = room; $('#parents').onclick = parents;
  $('#mute').onclick = e => { st.mute = !st.mute; save(); hush(); e.currentTarget.setAttribute('aria-pressed', !st.mute); };
}

// ---------- מהלך תחנה ----------
let run = null, lastQ = '';
function play(s) { const qs = s.qs(); if (VOICE[s.id]) pack(s.id); run = { s, qs, i: 0, n: qs.length, asked: 0, first: 0, gems: 0, wrongs: [], exam: !!s.exam }; lastQ = ''; step(); }
function frame(inner) {
  const pct = run.sprint ? 0 : Math.round(run.i / run.qs.length * 100);
  screen('play' + (run.exam ? ' exam' : ''), `<div class="top"><button id="quit" class="round" aria-label="חֲזָרָה לַמַּפָּה">${X}</button>${run.sprint ? '' : `<button id="how" class="round q" aria-label="אֵיךְ עוֹשִׂים?">?</button>`}${run.sprint ? `<b class="clock" id="clock">60</b>` : `<div class="prog" role="progressbar" aria-valuenow="${pct}"><i style="width:${Math.max(6, pct)}%"></i></div>`}${gemChip()}</div><section class="card">${inner}<div id="tip" role="status"></div>${run.q?.h && !run.exam && !run.sprint ? `<button id="hint">${BULB}<span>רֶמֶז</span></button>` : ''}</section><div id="cheer" role="status"></div>`);
  $('#quit').onclick = () => { run = null; home(); }; const w = $('#how'), h = $('#hint'); if (w) w.onclick = () => { tap(); help(run.s); };
  if (h) h.onclick = () => { tap(); tip(run.q.h); if (run.act) run.act(); };
}
// תיבת הסבר מתחת לשאלה: רמז (צהוב) או "למה זה לא מתאים" (ורוד)
function tip(t, bad) { const b = $('#tip'); if (!b) return; b.className = bad ? 'bad on' : 'on'; b.innerHTML = `${spk(t)}<p>${bad ? '<b>כִּמְעַט! נַסִּי שׁוּב.</b><br>' : ''}${t}</p>`; b.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); say(t, bad); }
// חלון "איך עושים?" : הסבר קצר, והדוגמאות נפתחות רק למי שרוצה
function help(s) {
  hush(); const [t, ex] = s ? HELP[s.id] : GENERAL, from = document.activeElement, d = document.createElement('div'); d.className = 'sheet';
  d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="אֵיךְ עוֹשִׂים?"><button class="round x" aria-label="סְגִירָה">${X}</button><h2>${s ? s.n : 'אֵיךְ מְשַׂחֲקִים?'}</h2><div class="what">${spk(t)}<p>${t}</p></div>
  <button class="more" aria-expanded="${!s}">${s ? 'הַרְאִי לִי דֻּגְמָאוֹת' : 'מָה יֵשׁ בַּמִּשְׂחָק?'}</button><ul class="ex"${s ? ' hidden' : ''}>${ex.map(e => `<li>${P(e[0])}<div><b>${e[1]}</b><p>${e[2]}</p></div>${spk(e[2])}</li>`).join('')}</ul>
  ${!s || s.id == 'houses' || s.id == 'fill' ? `<h3>הַסִּימָנִים וְהַצְּלִילִים</h3><div class="marks">${MARKS.map(m => `<button data-say="${m[1]}. ${m[2]}"><b>${m[0]}</b><span>${m[1]}</span><small>${m[2]}</small></button>`).join('')}</div>` : ''}
  <button class="go">${s ? 'הֵבַנְתִּי, מְשַׂחֲקִים!' : 'הֵבַנְתִּי!'}</button>${s ? '<button class="gen">הֶסְבֵּר כְּלָלִי עַל הַמִּשְׂחָק</button>' : ''}</div>`;
  const close = () => { hush(); d.remove(); removeEventListener('keydown', key); from?.focus?.({ preventScroll: true }); }, key = e => e.key == 'Escape' && close(); addEventListener('keydown', key);
  document.body.append(d); d.onclick = e => { if (e.target == d) close(); }; d.querySelector('.x').onclick = d.querySelector('.go').onclick = close;
  const m = d.querySelector('.more'), l = d.querySelector('.ex'); m.onclick = () => { l.hidden = !l.hidden; m.setAttribute('aria-expanded', !l.hidden); };
  const g = d.querySelector('.gen'); if (g) g.onclick = () => { close(); help(); }; d.querySelector('.x').focus({ preventScroll: true }); say(t, true);
}
const ask = q => `<h2 class="ask">${spk(q)}<span>${q}</span></h2>`;
function autoAsk(q) { if (q != lastQ && !run.sprint) { lastQ = q; later(() => say(q, true), 250); } }
const CH = ['כָּל הַכָּבוֹד!', 'מְעֻלֶּה!', 'אֵיזֶה יֹפִי!', 'נָכוֹן מְאוֹד!', 'אַלּוּפָה!', 'יֹפִי שֶׁל קְרִיאָה!'];
const cheer = (t, bad) => { const c = $('#cheer'); if (c) { c.textContent = t; c.className = bad ? 'bad on' : 'on'; if (bad) later(() => c.className = '', 1200); } };
// tries: מספר הטעויות בשאלה
function finish(q, tries, word) {
  const g = run.exam ? 0 : tries == 0 ? 10 : tries == 1 ? 5 : 2; run.asked++; if (!tries) run.first++;
  if (g) { addGems(g); run.gems += g; }
  if (!run.exam) { ding(); if (!q.why || run.sprint) cheer(CH[Math.random() * CH.length | 0] + (g ? ` \u2066+${g}\u2069` : '')); if (!tries) confetti(14); }
  const key = word || q.word || q.big; if (key) { if (tries) st.miss[key] = (st.miss[key] || 0) + 1; else if (st.miss[key]) { if (!--st.miss[key]) delete st.miss[key]; } save(); }
  if (tries && !run.exam && !run.sprint && !q.again && (!q.t || q.t == 'houses')) run.qs.push({ ...q, again: 1 }); // שאלה שהתפספסה חוזרת בסוף
  const w = word || q.word || (q.o || q.t == 'houses' ? q.big : ''), next = () => { run.i++; run.sprint ? sprintStep() : step(); };
  if (run.exam || run.sprint) return later(next, run.sprint ? 650 : 900);
  const why = q.why; $('#hint')?.remove(); if ($('#tip')) $('#tip').className = '';
  if (!why) { if (w) later(() => say(w, true), 350); return later(next, 1900); }
  // אחרי תשובה נכונה: ההסבר נשאר עד שלוחצים "הלאה"
  $('#cheer').className = ''; const d = document.createElement('div'); d.className = 'why'; d.setAttribute('role', 'status');
  d.innerHTML = `<div><b class="yay">${CH[Math.random() * CH.length | 0]} <span dir="ltr">+${g}</span></b><div class="what">${spk(why)}<p>${why}</p></div><button class="go">הָלְאָה</button></div>`;
  app.append(d); d.querySelector('.go').onclick = () => { tap(); next(); }; later(() => say(w && !why.includes(w) ? [w, why] : why, true), 350);
}
function step() { if (run.i >= run.qs.length) return results(); render(run.qs[run.i]); }
function render(q) { run.q = q; run.act = null; ({ houses: tHouses, build: tBuild, multi: tMulti, memory: tMemory, find: tFind, story: tStory, slides: tSlides, mix: tMix }[q.t] || tChoose)(q); }

function choiceBind(q, right) {
  let tries = 0, over = false; const bs = [...app.querySelectorAll('.opt')];
  bs.forEach(b => b.onclick = () => {
    if (over || b.disabled) return; const k = +b.dataset.k, ok = k == right;
    if (ok || run.exam) {
      over = true; if (!ok) { tries++; b.classList.add('no'); run.wrongs.push([q, k]); } tap();
      bs.forEach(x => +x.dataset.k == right ? x.classList.add('yes') : x.classList.add('dim'));
      const gap = $('.gap'); if (gap) { gap.textContent = q.o[right]; gap.classList.add('full'); }
      if (q.split) $('.word').innerHTML = q.split.map(x => `<i class="bead">${x}</i>`).join('');
      if (q.after) $('.after').innerHTML = P(q.after);
      finish(q, tries);
    } else { tries++; bonk(); b.disabled = true; b.classList.add('no'); q.no && !run.sprint ? tip(q.no(k), true) : cheer('כִּמְעַט! נַסִּי שׁוּב', true); }
  });
}
function tChoose(q) {
  const right = q.ai || 0, ix = q.keep ? q.o.map((_, i) => i) : shuf(q.o.map((_, i) => i)), pics = !!q.o[0].p;
  const g = q.gap && `<p class="word ${q.gap.join('').length > 12 ? 'sent' : ''}">${q.pre ? q.pre + '<br>' : ''}${q.gap[0]}${q.sp ? ' ' : ''}<span class="gap">${q.sp || q.gap.join('').length > 12 ? '؟'.replace('؟', '?') : '?'}</span>${q.gap[1]}</p>`;
  frame(`${ask(q.q)}${q.pic ? `<div class="scene">${P(q.pic)}</div>` : ''}${q.big ? `<p class="word ${q.big.length > 14 ? 'sent' : ''}">${q.big}</p>` : ''}${g || ''}<div class="opts ${pics ? 'pics' : ''} ${q.cls || ''} n${q.o.length}">${ix.map(i => `<button class="opt" data-k="${i}"${pics ? ` aria-label="תמונה"` : ''}>${pics ? P(q.o[i].p) : q.o[i]}</button>`).join('')}</div>`);
  choiceBind(q, right); autoAsk(q.q);
}
function tHouses(q) {
  frame(`${ask(q.q)}<div class="after"></div><p class="word">${q.big}</p><div class="opts houses">${HOUSES.map((h, i) => `<button class="opt h${i}" data-k="${i}"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 22 2h56l22 38z"/></svg><span>${h}</span></button>`).join('')}</div>`);
  choiceBind(q, q.a); autoAsk(q.q);
}
function tBuild(q) {
  const T = q.tiles, inner = t => q.pics ? P(t) : t; let k = 0, tries = 0; let ix = shuf(T.map((_, i) => i)); if (ix.every((v, i) => v == i)) ix.reverse();
  frame(`${ask(q.q)}${q.pic ? `<div class="scene small">${P(q.pic)}</div>` : ''}<div class="slots ${q.tall ? 'tall' : ''} ${q.pics ? 'pslots' : ''}">${T.map((_, i) => `<span class="slot">${q.tall || q.pics ? i + 1 : ''}</span>`).join('')}</div><div class="tiles ${q.tall ? 'tall' : ''} ${q.pics ? 'ptiles' : ''}">${ix.map(i => `<button class="tile" data-k="${i}">${inner(T[i])}</button>`).join('')}</div>`);
  const slots = app.querySelectorAll('.slot');
  const put = b => { slots[k].innerHTML = inner(T[k]); slots[k].classList.add('full'); b.disabled = true; b.classList.add('used'); k++; tap(); if (k == T.length) { finish(q, tries, q.word); } };
  app.querySelectorAll('.tile').forEach(b => b.onclick = () => { if (T[b.dataset.k] == T[k]) put(b); else { tries++; bonk(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); tip(q.tall || q.pics ? q.h : k ? U.next : U.first, true); } });
  let hints = 0; if (!q.tall && !q.pics) run.act = () => { if (!hints++) return; tries++; const b = [...app.querySelectorAll('.tile')].find(b => !b.disabled && T[b.dataset.k] == T[k]); if (b) put(b); };
  autoAsk(q.q);
}
function tMulti(q) {
  let left = q.yes.length, tries = 0; const all = shuf([...q.yes, ...q.no]);
  frame(`${ask(q.q)}<div class="opts pics multi">${all.map(k => `<button class="opt" data-k="${k}" aria-label="תמונה">${P(k)}</button>`).join('')}</div><p class="left">נִשְׁאֲרוּ <b>${left}</b></p>`);
  app.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (b.disabled) return; b.disabled = true; if (q.yes.includes(b.dataset.k)) { b.classList.add('yes'); tap(); $('.left b').textContent = --left; if (!left) finish(q, tries); } else { tries++; bonk(); b.classList.add('no'); tip(q.bad[b.dataset.k], true); } });
  autoAsk(q.q);
}
function tMemory(q) {
  const w = pick(WORDS, 6), cs = shuf(w.flatMap(x => [[x[0], P(x[0]), x[1]], [x[0], `<b>${x[1]}</b>`, x[1]]])); let open = [], found = 0, moves = 0;
  frame(`${ask(U.memory)}<div class="mem">${cs.map((c, i) => `<button class="mc" data-i="${i}" aria-label="קלף"><span class="bk"></span><span class="fr">${c[1]}</span></button>`).join('')}</div>`);
  app.querySelectorAll('.mc').forEach(b => b.onclick = () => {
    if (open.length > 1 || b.classList.contains('on')) return; b.classList.add('on'); tap(); open.push(b); if (open.length < 2) return; moves++;
    const [x, y] = open.map(o => cs[o.dataset.i]);
    if (x[0] == y[0]) { open.forEach(o => o.classList.add('ok')); open = []; found++; addGems(8); run.gems += 8; ding(); say(x[2], true); if (found == 6) { confetti(); finish(q, moves <= 13 ? 0 : 1); if (moves > 13 && moves <= 20) run.first += .7; } }
    else later(() => { open.forEach(o => o.classList.remove('on')); open = []; }, 1000);
  }); run.act = () => { if (open.length) return; const m = [...app.querySelectorAll('.mc:not(.on)')]; open = [0, 0]; m.forEach(b => b.classList.add('on')); later(() => { m.forEach(b => b.classList.remove('on')); open = []; }, 1800); }; autoAsk(U.memory);
}
function tFind(q) {
  const Q = U.find; let left = FIND.length, start = null, down = null, cur = null, hints = 0;
  frame(`${ask(Q)}<div class="grid">${GRID.map((r, y) => r.map((l, x) => `<span class="c" data-y="${y}" data-x="${x}">${l}</span>`).join('')).join('')}</div><ul class="bank">${FIND.map(f => `<li>${f[0]}</li>`).join('')}</ul>`);
  const G = $('.grid'), cell = (y, x) => G.children[y * 9 + x], done = new Set();
  const cells = f => Array.from({ length: f[4] }, (_, i) => f[3] == 'h' ? cell(f[1], f[2] + i) : cell(f[1] + i, f[2]));
  const clear = () => G.querySelectorAll('.sel').forEach(c => c.classList.remove('sel'));
  const line = (a, b) => { const ay = +a.dataset.y, ax = +a.dataset.x, by = +b.dataset.y, bx = +b.dataset.x, r = []; if (ay != by && ax != bx) return [a]; const n = Math.max(Math.abs(by - ay), Math.abs(bx - ax)); for (let i = 0; i <= n; i++) r.push(cell(ay + Math.sign(by - ay) * i, ax + Math.sign(bx - ax) * i)); return r; };
  const check = (a, b) => { const i = FIND.findIndex((f, i) => { const c = cells(f); return !done.has(i) && (c[0] == a && c.at(-1) == b || c[0] == b && c.at(-1) == a); }); if (i < 0) return false; done.add(i); cells(FIND[i]).forEach(c => c.classList.add('hit')); $('.bank').children[i].classList.add('ok'); addGems(6); run.gems += 6; ding(); say(FIND[i][0], true); if (!--left) { confetti(); finish(q, hints > 2 ? 1 : 0); } return true; };
  const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.c');
  G.onpointerdown = e => { const c = at(e); if (!c) return; e.preventDefault(); try { G.setPointerCapture(e.pointerId); } catch (_) {} down = cur = c; clear(); (start ? line(start, c) : [c]).forEach(x => x.classList.add('sel')); };
  G.onpointermove = e => { if (!down) return; const c = at(e); if (c && c != cur) { cur = c; start = null; clear(); line(down, c).forEach(x => x.classList.add('sel')); } };
  G.onpointerup = () => { if (!down) return; if (cur != down) { check(down, cur) || bonk(); clear(); start = null; } else if (start && start != down) { check(start, down) || bonk(); clear(); start = null; } else { start = down; tap(); } down = null; };
  G.onpointercancel = () => { down = null; start = null; clear(); };
  run.act = () => { hints++; const f = FIND.find((_, i) => !done.has(i)); if (f) { const c = cells(f)[0]; c.classList.remove('blink'); void c.offsetWidth; c.classList.add('blink'); } };
  autoAsk(Q);
}
function tStory(q) {
  const Q = U.story;
  frame(`${ask(Q)}<div class="story"><div class="sp">${P(q.pic)}</div><h3>${q.title}</h3>${q.lines.map(l => `<button class="ln">${l}</button>`).join('')}</div><button class="go">קָרָאתִי!</button>`);
  app.querySelectorAll('.ln').forEach((b, i) => b.onclick = () => { app.querySelectorAll('.ln').forEach(x => x.classList.remove('on')); b.classList.add('on'); say(q.lines[i]); });
  $('.go').onclick = () => { hush(); run.n--; addGems(15); run.gems += 15; ding(); run.i++; step(); }; autoAsk(Q);
}
function tSlides(q) {
  let i = 0; const draw = () => { frame(`<h2 class="ask"><span>${q.title}</span></h2><div class="scene xl">${P(q.s[i][0])}<b class="num">${i + 1}</b></div><p class="tale">${q.s[i][1]}</p>${spk(q.s[i][1]).replace('class="spk"', 'class="spk wide"').replace('</button>', '<span>הַקְשִׁיבִי</span></button>')}<button class="go">${i < q.s.length - 1 ? 'הָלְאָה' : 'הֵבַנְתִּי!'}</button>`); later(() => say(q.s[i][1], true), 250); $('.go').onclick = () => { tap(); if (++i < q.s.length) draw(); else { run.n--; addGems(10); run.gems += 10; run.i++; step(); } }; }; draw();
}
// ניסוי: קודם משערים, אחר כך מוזגים ורואים
const COL = { water: '#6cc8ee', juice: '#ff9a2e', oil: '#d3cf2f' };
function tMix(q) {
  const [a, b, mix] = q.e, Q = mixAsk(q.e);
  const lower = a == 'oil' ? b : a, blend = '#ffc27a', heavy = COL[lower];
  frame(`${ask(Q)}<div class="lab">${P(a, 'bot')}<svg class="glass" viewBox="0 0 100 120" aria-label="כוס"><path d="M18 8h64l-8 106H26z" fill="#eafaff" stroke="#9fd3e2" stroke-width="3"/><clipPath id="cg"><path d="M20 10h60l-7.500 102h-45z"/></clipPath><g clip-path="url(#cg)"><rect class="l1" x="10" y="114" width="80" height="60" fill="${heavy}"/><rect class="l2" x="10" y="114" width="80" height="30" fill="${mix ? COL[b] : COL.oil}"/><g class="bub" fill="${mix ? '#fff' : COL.oil}">${[30, 42, 54, 66, 72, 36].map((x, i) => `<circle cx="${x}" cy="${72 + i * 6}" r="${3 + i % 3}"/>`).join('')}</g></g></svg>${P(b, 'bot')}</div><div class="opts long"><button class="opt" data-k="1">מִתְעַרְבְּבִים</button><button class="opt" data-k="0">לֹא מִתְעַרְבְּבִים</button></div>`);
  app.querySelectorAll('.opt').forEach(o => o.onclick = () => {
    $('#hint')?.remove(); $('#tip').className = ''; app.querySelectorAll('.opt').forEach(x => x.disabled = true); o.classList.add('pick'); tap(); const ok = +o.dataset.k == mix, L = $('.lab'); L.classList.add('pour'); [0, .2, .4, .6].forEach(t => tone(320 + t * 300, t, .15, 'sine'));
    later(() => { L.classList.add('stir'); }, 1500);
    later(() => { L.classList.add(mix ? 'mixed' : 'split'); if (mix) L.querySelectorAll('rect').forEach(r => r.setAttribute('fill', blend)); }, 3300);
    later(() => { const t = mixTell(q.e); $('.opts').outerHTML = `<p class="tale">${ok ? 'הַהַשְׁעָרָה שֶׁלָּךְ נְכוֹנָה!' : 'אֵיזוֹ הַפְתָּעָה!'}<br>${t}</p><button class="go">הָלְאָה</button>`; say(t, true); ding(); addGems(10); run.gems += 10; run.asked++; run.first++; $('.go').onclick = () => { run.i++; step(); }; }, 4000);
  }); autoAsk(Q);
}

// ---------- סיום ----------
function results() {
  const r = run, sc = r.asked ? r.first / r.asked : 1, id = r.s.id;
  if (r.exam) return cert(Math.round(sc * 100));
  const n = sc >= .85 ? 3 : sc >= .6 ? 2 : 1, bonus = n * 10, was = st.stars[id] || 0; st.stars[id] = Math.max(was, n); addGems(bonus); save();
  screen('res', `<div class="card end"><div class="scene xl">${P(r.s.pic)}</div><div class="bigstars">${starRow(n)}</div><h2>${n == 3 ? 'אַלּוּפָה!' : n == 2 ? 'כָּל הַכָּבוֹד!' : 'סִיַּמְתְּ! יֹפִי שֶׁל הַתְמָדָה'}</h2><p class="won">${P('diamond')}<b dir="ltr">+${r.gems + bonus}</b></p><button class="go" id="map">לַמַּפָּה</button><button class="go alt" id="again">עוֹד פַּעַם</button></div>`);
  fanfare(); confetti(60); $('#map').onclick = home; $('#again').onclick = () => play(r.s);
}
// אחרי המבחן: כל טעות עם התשובה הנכונה וההסבר
const show = (q, k) => q.t == 'houses' ? HOUSES[k] : q.o[k].p ? P(q.o[k].p) : q.o[k];
const review = () => !run?.wrongs?.length ? '' : `<h3>מָה לוֹמְדִים מֵהַטָּעֻיּוֹת?</h3><ul class="rev">${run.wrongs.map(([q, k]) => `<li><p class="rq">${q.big ? `<b>${q.big}</b>` : q.gap ? `<b>${q.pre || ''} ${q.gap[0]}${q.sp ? ' ' : ''}__${q.gap[1]}</b>` : q.pic ? P(q.pic) : q.q}</p><div class="ra"><span class="bad">${show(q, k)}</span><span class="good">${show(q, q.t == 'houses' ? q.a : q.ai || 0)}</span></div><div class="what">${spk(q.why)}<p>${q.why}</p></div></li>`).join('')}</ul>`;
function cert(score) {
  const n = score >= 85 ? 3 : score >= 60 ? 2 : 1, g = score; st.exam = Math.max(st.exam, score); st.stars.exam = Math.max(st.stars.exam || 0, n); addGems(g); save();
  screen('res', `<div class="card end cert">${P('medal', 'medal')}<h2>${score >= 60 ? 'תְּעוּדַת הִצְטַיְּנוּת' : 'סִיַּמְתְּ אֶת הַמִּבְחָן!'}</h2><label for="nm">הַשֵּׁם שֶׁלִּי</label><input id="nm" maxlength="20" autocomplete="off" value="${esc(st.name)}"><p class="score"><b>${score}</b> מִתּוֹךְ 100</p><div class="bigstars">${starRow(n)}</div><p class="won">${P('diamond')}<b dir="ltr">+${g}</b></p>${review()}<button class="go" id="map">לַמַּפָּה</button><button class="go alt" id="again">מִבְחָן נוֹסָף</button></div>`);
  fanfare(); confetti(90); $('#nm').oninput = e => { st.name = e.target.value; save(); }; $('#map').onclick = home; $('#again').onclick = () => play(ST.at(-1));
}

// ---------- מרוץ דקה ----------
function sprint() { run = { sprint: 1, qs: [], i: 0, asked: 0, first: 0, gems: 0, wrongs: [], end: Date.now() + 60000 }; tap(); sprintStep(); }
function sprintStep() {
  if (Date.now() >= run.end) return sprintEnd(); run.qs = [sprintQ()]; const q = { ...run.qs[0], after: 0 }; render(q);
  const t = () => { const s = Math.max(0, Math.ceil((run.end - Date.now()) / 1000)), c = $('#clock'); if (c) { c.textContent = s; c.classList.toggle('hot', s <= 10); } if (!s) sprintEnd(); }; t(); if (run && run.sprint && !run.over) clock = setInterval(t, 250);
}
function sprintEnd() {
  const n = run.first, rec = n > st.best; run.over = 1; if (rec) st.best = n; save();
  screen('res', `<div class="card end"><div class="scene xl">${P('sun')}</div><h2>${rec ? 'שִׂיא חָדָשׁ!' : 'נִגְמַר הַזְּמַן!'}</h2><p class="score"><b>${n}</b> תְּשׁוּבוֹת נְכוֹנוֹת</p><p>הַשִּׂיא שֶׁלָּךְ: ${st.best}</p><p class="won">${P('diamond')}<b dir="ltr">+${run.gems}</b></p><button class="go" id="again">עוֹד סִבּוּב</button><button class="go alt" id="map">לַמַּפָּה</button></div>`);
  fanfare(); if (rec) confetti(60); $('#map').onclick = home; $('#again').onclick = sprint;
}

// ---------- החדר ----------
// משטחים שאפשר להניח עליהם: מ-x, עד x, גובה המשטח (ביחידות הציור)
const TOPS = [[212, 396, 122], [212, 396, 218], [24, 192, 296]], FLOAT = ['balloon', 'kite'];
function room() {
  tap(); const at = i => st.pos[i] || [15 + (ITEMS.findIndex(x => x[0] == i) * 29) % 70, 82];
  screen('room', `<div class="top"><button id="quit" class="round" aria-label="חֲזָרָה לַמַּפָּה">${X}</button><h1>הַחֶדֶר שֶׁלִּי</h1>${gemChip()}</div>
  <div class="stage"><svg viewBox="0 0 400 540" aria-hidden="true"><rect width="400" height="390" fill="#ffc4a8"/><path d="M0 0h400v14H0z" fill="#fff"/><path d="M0 380h400v160H0z" fill="#d99a63"/><path d="M0 418h400M0 462h400M0 506h400" stroke="#c4834c" stroke-width="3"/><rect y="374" width="400" height="10" fill="#fff"/><g transform="translate(0 20)"><rect x="38" y="40" width="150" height="120" rx="8" fill="#fff"/><rect x="48" y="50" width="130" height="100" fill="#a5e6f2"/><circle cx="146" cy="76" r="15" fill="#ffd23f"/><path d="M48 108h130v42H48z" fill="#22aeb4"/><path d="M48 138c40-12 80-8 130 2v10H48z" fill="#f6d28a"/><path d="M113 50v100" stroke="#fff" stroke-width="6"/><path d="M30 34h166v10H30z" fill="#12a5a8"/><path d="M32 44h26c4 40-6 90-24 122zM194 44h-26c-4 40 6 90 24 122z" fill="#ff7d7f"/></g><path d="M234 130v18l16-18zM374 130v18l-16-18z" fill="#7c4a2d"/><rect x="212" y="122" width="184" height="11" rx="4" fill="#a8623a"/><rect x="212" y="122" width="184" height="4" rx="2" fill="#c98052"/><path d="M234 226v18l16-18zM374 226v18l-16-18z" fill="#7c4a2d"/><rect x="212" y="218" width="184" height="11" rx="4" fill="#a8623a"/><rect x="212" y="218" width="184" height="4" rx="2" fill="#c98052"/><g transform="translate(0 130)"><rect x="222" y="150" width="172" height="80" rx="14" fill="#a8623a"/><rect x="214" y="206" width="186" height="66" rx="10" fill="#fff"/><path d="M214 226h186v46H214z" fill="#12a5a8"/><path d="M214 226h186v10H214z" fill="#7bd6d2"/><rect x="238" y="184" width="62" height="32" rx="12" fill="#fff6e4"/><rect x="314" y="184" width="62" height="32" rx="12" fill="#fff6e4"/><path d="M222 272h10v18h-10zM380 272h10v18h-10z" fill="#7c4a2d"/></g><path d="M36 398h14v14H36zM166 398h14v14h-14z" fill="#7c4a2d"/><rect x="30" y="300" width="156" height="102" rx="8" fill="#f2b45f"/><rect x="24" y="296" width="168" height="11" rx="5" fill="#c98052"/><rect x="38" y="311" width="140" height="28" rx="6" fill="#ffe7b8"/><circle cx="80" cy="325" r="5" fill="#ff7d7f"/><circle cx="136" cy="325" r="5" fill="#ff7d7f"/><rect x="38" y="341" width="140" height="28" rx="6" fill="#ffe7b8"/><circle cx="80" cy="355" r="5" fill="#ff7d7f"/><circle cx="136" cy="355" r="5" fill="#ff7d7f"/><rect x="38" y="371" width="140" height="26" rx="6" fill="#ffe7b8"/><circle cx="80" cy="385" r="5" fill="#ff7d7f"/><circle cx="136" cy="385" r="5" fill="#ff7d7f"/><ellipse cx="130" cy="472" rx="110" ry="30" fill="#ffe4b3"/><ellipse cx="130" cy="472" rx="84" ry="21" fill="none" stroke="#ff5a5f" stroke-width="5"/></svg>
  ${st.own.map(i => `<button class="it" data-k="${i}" aria-label="${ITEMS.find(x => x[0] == i)?.[1] || ''}" style="left:${at(i)[0]}%;top:${at(i)[1]}%">${P(i)}</button>`).join('')}</div>
  <p class="tip">${st.own.length ? 'גַּרְרִי אֶת הַדְּבָרִים לַמַּדָּף, לַשִּׁדָּה אוֹ לְכָל מָקוֹם בַּחֶדֶר.' : 'קְנִי דְּבָרִים לַחֶדֶר עִם הַיַּהֲלוֹמִים שֶׁלָּךְ!'}</p>
  <div class="shop">${ITEMS.map(([k, n, c]) => st.own.includes(k) ? '' : `<button class="buy ${st.gems < c ? 'poor' : ''}" data-k="${k}">${P(k)}<b>${n}</b><span>${P('diamond')}${c}</span></button>`).join('') || '<p class="tip">קָנִית הַכֹּל! אֵיזֶה חֶדֶר יָפֶה!</p>'}</div>`);
  $('#quit').onclick = home; const stage = $('.stage');
  app.querySelectorAll('.buy').forEach(b => b.onclick = () => { const it = ITEMS.find(x => x[0] == b.dataset.k); if (st.gems < it[2]) { bonk(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('.tip').textContent = `חֲסֵרִים לָךְ עוֹד ${it[2] - st.gems} יַהֲלוֹמִים.`; return; } st.gems -= it[2]; st.own.push(it[0]); save(); room(); fanfare(); confetti(24); });
  app.querySelectorAll('.it').forEach(b => {
    const move = (x, y) => { st.pos[b.dataset.k] = [Math.min(94, Math.max(6, x)), Math.min(94, Math.max(8, y))]; [b.style.left, b.style.top] = st.pos[b.dataset.k].map(v => v + '%'); };
    // קרוב למדף או לשידה? הדבר נעמד בדיוק עליהם
    const rest = () => { const k = b.dataset.k, [x, y] = at(k), size = b.offsetWidth / stage.clientWidth * 400, bb = b.querySelector('svg').getBBox(), low = (bb.y + bb.height - 50) / 100 * size;
      const t = !FLOAT.includes(k) && TOPS.find(t => x * 4 > t[0] && x * 4 < t[1] && Math.abs(y * 5.4 + low - t[2]) < 30); if (t) move(Math.min(t[1] - size / 2, Math.max(t[0] + size / 2, x * 4)) / 4, (t[2] - low) / 5.4); };
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('drag'); tap(); }; b.onpointermove = e => { if (!b.classList.contains('drag')) return; const r = stage.getBoundingClientRect(); move((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('drag'); rest(); save(); };
    b.onkeydown = e => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (d) { e.preventDefault(); const q = at(b.dataset.k); move(q[0] + d[0], q[1] + d[1]); save(); } };
  });
}

// ---------- להורים ----------
function parents() {
  const m = Object.entries(st.miss).sort((a, b) => b[1] - a[1]).slice(0, 15);
  screen('par', `<div class="top"><button id="quit" class="round" aria-label="חזרה למפה">${X}</button><h1>להורים</h1><span></span></div><section class="card"><p>נצברו ${st.total} יהלומים. ${st.exam ? `הציון הטוב במבחן: ${st.exam}.` : 'המבחן הגדול נפתח אחרי ' + NEED + ' תחנות.'} שיא במרוץ דקה: ${st.best}.</p><h2>כדאי לחזור על</h2>${m.length ? `<ul class="miss">${m.map(x => `<li>${esc(x[0])}</li>`).join('')}</ul>` : '<p>עדיין אין מילים שהתפספסו.</p>'}<h2>התחנות והעמודים בחוברת</h2><ul class="lst">${ST.map(s => `<li><span>${s.n}</span><small>עמ׳ <bdi>${s.pg}</bdi></small><span class="stars">${starRow(st.stars[s.id] || 0)}</span></li>`).join('')}</ul><h2>שמירת ההתקדמות</h2><p>${saved ? 'היהלומים, הכוכבים והחדר נשמרים אחרי כל תשובה, וחוזרים כשפותחים שוב את המשחק באותו דפדפן ובאותו קישור.' : '<b>הדפדפן הזה לא מאפשר לשמור. ייתכן שזו גלישה פרטית. כדאי להעתיק את קוד הגיבוי לפני שסוגרים.</b>'} מחיקת נתוני הגלישה מוחקת גם את ההתקדמות. קוד הגיבוי מעביר אותה לדפדפן או לטלפון אחר.</p><div class="bk2"><button class="reset" id="copy">העתקת קוד גיבוי</button><label for="code">קוד הגיבוי, או קוד להדבקה</label><textarea id="code" rows="3" dir="ltr" spellcheck="false"></textarea><button class="reset" id="load">שחזור מהקוד</button><p id="msg" role="status"></p></div><h2>הסברים והקראה</h2><p>ההקראה האוטומטית פועלת כשכפתור הצליל במסך הראשי פתוח.</p><p>בכל תחנה יש כפתור ? עם הסבר ודוגמאות, ובכל שאלה יש רמז שאינו מוריד יהלומים. רק ברמז השני בהרכבת שמות ובתפזורת המשחק עוזר לפתור, וזה משפיע על הכוכבים.</p><button class="reset" id="reset">התחלה מחדש</button></section>`);
  $('#quit').onclick = home; const msg = t => { $('#msg').textContent = t; };
  $('#copy').onclick = () => { const c = $('#code'); c.value = encode(); c.select(); const no = () => msg('הקוד מופיע בתיבה. סמנו אותו והעתיקו.'); try { navigator.clipboard.writeText(c.value).then(() => msg('הקוד הועתק. שמרו אותו, למשל בהודעה לעצמכם.'), no); } catch (e) { no(); } };
  let ready = ''; $('#load').onclick = () => { const v = $('#code').value.trim(); let o; try { o = unpack(v); } catch (e) { return msg('הקוד לא תקין. ודאו שהועתק כולו.'); } if (ready != v) { ready = v; return msg(`בקוד יש ${o.gems} יהלומים. השחזור יחליף את ההתקדמות שכאן (${st.gems} יהלומים). לחצו שוב לאישור.`); } st = o; save(); home(); };
  let sure = 0; $('#reset').onclick = e => { if (!sure++) { e.target.textContent = 'למחוק את כל ההתקדמות? לחצו שוב לאישור'; return; } st = { ...FRESH(), mute: st.mute }; save(); home(); };
}
home();
