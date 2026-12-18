/* Matheinseln – Oberfläche, Karte und Spielablauf */
{
  const { checkPart, gen, fmt } = window.MI;
  const { TOPICS, SELF, REFL, DIAG, TRAIN, MISSIONS } = window.MI_DATA;
  const KEY = 'matheinseln-v1';
  const $ = (id) => document.getElementById(id);
  const main = $('main');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SQ0 = [-3, null, 1, null, 0, null, null, null, null];
  const fresh = () => ({ v: 1, name: '', xp: 0, streak: 0, best: 0,
    diag: { self: {}, phase: 'self', i: 0, res: {}, refl: ['', '', ''] },
    train: {}, endless: {}, miss: {}, sq: SQ0.slice(), badges: [] });
  let S = fresh();
  const ui = { val: {}, pick: {}, ord: {}, fb: {}, tries: {}, shown: {}, tab: {}, ex: {}, gen: {}, genN: {}, sqSel: null, confirm: '', copy: '', focus: null, after: null };
  const REG = {};

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ohne Speicher spielbar */ } }
  function load(d) {
    let s = d && d.v === 1 ? d : null;
    if (!s) try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    const f = fresh();
    S = Object.assign(f, s || {});
    S.diag = Object.assign(fresh().diag, S.diag || {});
    if (!Array.isArray(S.sq) || S.sq.length !== 9) S.sq = SQ0.slice();
  }

  /* ---------- Auswertungshilfen ---------- */
  const AMPN = { g: 'grün', y: 'gelb', r: 'rot' };
  const amp = (s) => (s >= 5 ? 'g' : s >= 3 ? 'y' : 'r');
  const diagDone = () => S.diag.phase === 'done';
  const diagScore = (t) => DIAG.filter((d) => d.t === t && S.diag.res[d.id] && S.diag.res[d.id].ok).length;
  const selfAvg = (t) => {
    const v = SELF.map((x, i) => [x[0], S.diag.self[i]]).filter(([tt, val]) => tt === t && val != null).map(([, val]) => val);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const selfAmp = (t) => { const a = selfAvg(t); return a == null ? null : a >= 1.5 ? 'g' : a >= 0.75 ? 'y' : 'r'; };
  const tk = (t, s, i) => `t${t}-${s}-${i}`;
  const stufeCount = (t, s) => TRAIN[t][s].filter((_, i) => S.train[tk(t, s, i)]).length;
  const stufeDone = (t, s) => stufeCount(t, s) === TRAIN[t][s].length;
  const isleStars = (t) => (stufeDone(t, 's1') ? 1 : 0) + (stufeDone(t, 's2') ? 1 : 0) + ((S.endless[t] || 0) >= 5 ? 1 : 0);
  const missDone = () => MISSIONS.filter((m) => S.miss[m.id] && S.miss[m.id].done).length;
  const stars = (n, of) => '★'.repeat(n) + '☆'.repeat((of || 3) - n);

  const BADGES = [
    { id: 'diag', n: 'Erste Fahrt', d: 'Diagnose abgeschlossen', ok: () => diagDone() },
    ...TOPICS.map((t) => ({ id: 't' + t.id, n: t.badge, d: `Stufe 2 geschafft: ${t.name}`, ok: () => stufeDone(t.id, 's2') })),
    { id: 'serie', n: 'Zehnerserie', d: '10 Aufgaben in Folge beim ersten Versuch richtig', ok: () => S.best >= 10 },
    { id: 'endlos', n: 'Dauertraining', d: '20 Aufgaben im Endlos-Training gelöst', ok: () => Object.values(S.endless).reduce((a, b) => a + b, 0) >= 20 },
    { id: 'mission', n: 'Erste Mission', d: 'Eine Expertenmission gelöst', ok: () => missDone() >= 1 },
    { id: 'leucht', n: 'Leuchtfeuer', d: 'Alle Expertenmissionen gelöst', ok: () => missDone() === MISSIONS.length },
  ];

  function gain(xp, first) {
    S.xp += xp;
    if (first === true) { S.streak++; S.best = Math.max(S.best, S.streak); } else if (first === false) S.streak = 0;
  }
  function badgeCheck() {
    for (const b of BADGES) if (!S.badges.includes(b.id) && b.ok()) { S.badges.push(b.id); toast(`Neues Abzeichen: ${b.n}`); }
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove('on'), 3400);
  }
  const PRAISE = ['Richtig!', 'Stark!', 'Genau so!', 'Treffer!', 'Super gerechnet!'];
  const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

  /* ---------- Zeichnungen ---------- */
  const palm = (x, y, s, f) => `<g transform="translate(${x},${y}) scale(${s * (f || 1)},${s})"><path d="M0,0 C2,-14 6,-26 14,-36" stroke="#7a5230" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#2e9e62"><path d="M14,-36 C4,-44 -10,-42 -16,-32 C-6,-38 4,-38 14,-36Z"/><path d="M14,-36 C22,-48 36,-48 44,-38 C32,-42 22,-40 14,-36Z"/><path d="M14,-36 C8,-50 12,-60 22,-66 C16,-56 16,-46 14,-36Z"/><path d="M14,-36 C26,-36 36,-28 38,-18 C30,-28 22,-32 14,-36Z"/></g><circle cx="14" cy="-34" r="3.5" fill="#6b3f1f"/></g>`;
  const LM = {
    basis: () => `${palm(-58, -4, 0.75, -1)}<path d="M-44,-6 L-12,-60 L20,-6Z" fill="var(--coral)"/><path d="M-12,-60 L20,-6 L4,-6Z" fill="#c9472b"/><path d="M-12,-60 L-21,-6 L-5,-6Z" fill="#6e2413"/><rect x="-13" y="-82" width="2.5" height="24" fill="#4a3b33"/><path d="M-10.5,-82 L10,-75 L-10.5,-68Z" fill="#fff"/><rect x="28" y="-22" width="24" height="17" rx="2" fill="#8a5a3b"/><rect x="28" y="-22" width="24" height="5" fill="#a8734f"/>`,
    1: () => `${palm(-62, -4, 0.8)}<path fill="#7b5a4b" d="M-46,-4 C-34,-24 -22,-62 -12,-74 L12,-74 C22,-62 34,-24 46,-4Z"/><path fill="#a17a66" d="M-46,-4 C-34,-24 -22,-62 -12,-74 L-3,-74 C-10,-56 -16,-26 -18,-4Z"/><path fill="var(--coral)" d="M-12,-74 C-6,-80 6,-80 12,-74 C9,-66 6,-56 4,-44 C1,-56 -3,-62 -7,-66 C-9,-70 -11,-72 -12,-74Z"/><g class="smoke"><circle cx="4" cy="-92" r="9"/><circle cx="16" cy="-108" r="12"/><circle cx="32" cy="-122" r="14"/></g><text class="lmt" x="16" y="-102">−</text><text class="lmt" x="32" y="-115">+</text>`,
    2: () => `${palm(46, -4, 0.8)}<rect x="-3" y="-34" width="6" height="30" fill="#7a5230"/><g transform="translate(-4,-62)"><path fill="#f6b24f" stroke="#b86e1c" stroke-width="3" d="M0,0 L0,-28 A28,28 0 1,0 24.25,-14Z"/><path d="M0,0 L24.25,14 M0,0 L0,28 M0,0 L-24.25,14 M0,0 L-24.25,-14" stroke="#b86e1c" stroke-width="2"/><path fill="#ffd27a" stroke="#b86e1c" stroke-width="3" d="M7,-4 L7,-32 A28,28 0 0,1 31.25,-18Z"/></g>`,
    3: () => `<rect x="16" y="-3" width="66" height="9" rx="2" fill="#8a5a3b"/><g fill="#6b4329"><rect x="26" y="5" width="4" height="13"/><rect x="48" y="5" width="4" height="13"/><rect x="70" y="5" width="4" height="13"/></g><rect x="-44" y="-44" width="46" height="38" fill="#fff4e0"/><rect x="-44" y="-44" width="12" height="38" fill="#fffaf2"/><path d="M-50,-42 L-21,-68 L8,-42Z" fill="var(--coral)"/><path d="M-21,-68 L8,-42 L-6,-42Z" fill="#c9472b"/><rect x="-26" y="-24" width="11" height="18" fill="#7a5230"/><rect x="26" y="-34" width="4" height="30" fill="#6b4329"/><rect x="10" y="-64" width="36" height="32" rx="5" fill="#0b6e8a"/><text class="lmt w" x="28" y="-40">%</text>`,
    4: () => `${palm(-52, -4, 0.75, -1)}<rect x="-18" y="-92" width="36" height="88" fill="#d8cfbf"/><rect x="-18" y="-92" width="11" height="88" fill="#efe8db"/><g fill="#d8cfbf"><rect x="-22" y="-102" width="10" height="12"/><rect x="-5" y="-102" width="10" height="12"/><rect x="12" y="-102" width="10" height="12"/></g><rect x="-22" y="-92" width="44" height="5" fill="#bfb4a2"/><path d="M-5,-58 v-12 a5,5 0 0 1 10,0 v12Z" fill="#06364a"/><path d="M-7,-4 v-16 a7,7 0 0 1 14,0 v16Z" fill="#7a5230"/><rect x="-1" y="-128" width="2.5" height="28" fill="#4a3b33"/><path d="M1.5,-128 L26,-120 L1.5,-112Z" fill="var(--coral)"/><text class="lmt s" x="11" y="-115.5">x</text>`,
    5: () => `${palm(52, -4, 0.75)}<path d="M-22,-4 L22,-4 L10,-14 L-10,-14Z" fill="#7b5a4b"/><rect x="-3" y="-72" width="6" height="60" fill="#8b6a58"/><rect x="-46" y="-74" width="92" height="5" rx="2" fill="#5b4236"/><circle cx="0" cy="-72" r="6" fill="var(--coral)"/><path d="M-40,-70 L-52,-42 M-40,-70 L-28,-42 M40,-70 L28,-42 M40,-70 L52,-42" stroke="#5b4236" stroke-width="1.5"/><path d="M-56,-42 h32 a16,8 0 0 1 -32,0Z" fill="#e8c26a"/><path d="M24,-42 h32 a16,8 0 0 1 -32,0Z" fill="#e8c26a"/><rect x="-50" y="-58" width="20" height="16" rx="2" fill="#06364a"/><text class="lmt w s" x="-40" y="-45">x</text><circle cx="33" cy="-48" r="6" fill="#06364a"/><circle cx="47" cy="-48" r="6" fill="#06364a"/>`,
    leucht: () => `<path class="beam" d="M0,-108 L-78,-142 L-78,-76Z"/><path d="M-16,-4 L-10,-96 L10,-96 L16,-4Z" fill="#fff"/><path d="M-14.57,-26 L-13.52,-42 L13.52,-42 L14.57,-26Z" fill="var(--coral)"/><path d="M-12.48,-58 L-11.43,-74 L11.43,-74 L12.48,-58Z" fill="var(--coral)"/><path d="M2,-4 L16,-4 L10,-96 L1,-96Z" fill="#06364a" opacity=".12"/><rect x="-15" y="-100" width="30" height="5" fill="#06364a"/><rect x="-9" y="-116" width="18" height="16" fill="#ffe08a"/><path d="M-12,-116 L0,-130 L12,-116Z" fill="var(--coral)"/>`,
  };
  const isleBase = (r) => `<ellipse rx="${r * 1.22}" ry="${r * 0.5}" cy="${r * 0.16}" class="shoal"/><path class="sand" d="M${-r},0 C${-r},${-r * 0.42} ${-r * 0.35},${-r * 0.55} ${r * 0.1},${-r * 0.5} C${r * 0.68},${-r * 0.46} ${r},${-r * 0.22} ${r},${r * 0.04} C${r},${r * 0.34} ${r * 0.42},${r * 0.42} 0,${r * 0.4} C${-r * 0.62},${r * 0.42} ${-r},${r * 0.3} ${-r},0Z"/><path class="sand2" d="M${-r},0 C${-r},${r * 0.3} ${-r * 0.62},${r * 0.42} 0,${r * 0.4} C${r * 0.42},${r * 0.42} ${r},${r * 0.34} ${r},${r * 0.04} C${r * 0.7},${r * 0.24} ${-r * 0.4},${r * 0.26} ${-r},0Z"/>`;

  const ST = [
    { k: 'basis', x: 150, y: 455, r: 82, href: '#diagnose', name: 'Basislager', sub: 'Diagnose' },
    { k: 1, x: 300, y: 240, r: 80 },
    { k: 2, x: 475, y: 452, r: 84 },
    { k: 3, x: 565, y: 205, r: 78 },
    { k: 4, x: 735, y: 442, r: 80 },
    { k: 5, x: 795, y: 175, r: 76 },
    { k: 'leucht', x: 905, y: 330, r: 64, href: '#missionen', name: 'Leuchtturm', sub: 'Expertenmissionen' },
  ].map((s) => (typeof s.k === 'number' ? Object.assign(s, { href: `#insel-${s.k}`, name: TOPICS[s.k - 1].isle, sub: TOPICS[s.k - 1].name }) : s));

  const flagOf = (k) => (typeof k === 'number' && diagDone() ? amp(diagScore(k)) : null);
  function stationAria(s) {
    if (s.k === 'basis') return `Basislager: Diagnose, ${diagDone() ? 'abgeschlossen' : Object.keys(S.diag.res).length + ' von ' + DIAG.length + ' Aufgaben'}`;
    if (s.k === 'leucht') return `Leuchtturm: Expertenmissionen, ${missDone()} von ${MISSIONS.length} gelöst`;
    const f = flagOf(s.k);
    return `${s.name}: ${s.sub}, ${f ? 'Ampel ' + AMPN[f] + ', ' : ''}${isleStars(s.k)} von 3 Sternen`;
  }

  function mapSVG(recK) {
    const waves = [[60, 300], [410, 95], [690, 90], [610, 565], [870, 520], [385, 330], [190, 120], [950, 460], [40, 575], [640, 330], [960, 95]]
      .map(([x, y]) => `<path class="wave" d="M${x},${y} q8,-7 16,0 t16,0"/>`).join('');
    const isles = ST.map((s) => {
      const f = flagOf(s.k), r = s.r, sc = r / 80;
      const flag = typeof s.k === 'number' ? `<g transform="translate(${r * 0.62},${-r * 0.18})"><rect x="-1.2" y="-38" width="2.4" height="38" fill="#4a3b33"/><path d="M1.2,-38 L26,-30 L1.2,-22Z" class="flag ${f || 'u'}"/>${f ? '' : '<text class="lmt s" x="10" y="-26.5">?</text>'}</g>` : '';
      const ly = r * 0.62 + 26;
      const st = typeof s.k === 'number' ? `<text class="stl" y="${ly + 40}">${stars(isleStars(s.k))}</text>` : s.k === 'leucht' ? `<text class="stl" y="${ly + 40}">${missDone()}/${MISSIONS.length}</text>` : '';
      return `<a href="${s.href}" class="isle" aria-label="${esc(stationAria(s))}"><g transform="translate(${s.x},${s.y})">${recK === s.k ? `<ellipse class="ring" rx="${r * 1.36}" ry="${r * 0.64}" cy="${r * 0.14}"/>` : ''}${isleBase(r)}<g transform="scale(${sc})">${LM[s.k]()}</g>${flag}<text class="lbl" y="${ly}">${esc(s.name)}</text><text class="sublbl" y="${ly + 21}">${esc(s.sub)}</text>${st}</g></a>`;
    }).join('');
    return `<svg class="map" viewBox="0 0 1000 600" aria-label="Inselkarte mit sieben Stationen">
<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sea1)"/><stop offset="1" style="stop-color:var(--sea2)"/></linearGradient></defs>
<rect width="1000" height="600" fill="url(#sea)"/>${waves}
<g transform="translate(66,70)" class="compass"><circle r="32"/><path d="M0,-28 L6,-6 L28,0 L6,6 L0,28 L-6,6 L-28,0 L-6,-6Z"/><text y="-38">N</text></g>
<path class="route" d="M150,455 Q215,330 300,240 Q410,350 475,452 Q495,300 565,205 Q665,320 735,442 Q755,300 795,175 Q860,235 905,330"/>
${isles}
<g transform="translate(262,548)"><g class="bob"><path d="M-34,0 L34,0 C28,14 -28,14 -34,0Z" fill="#8a5a3b"/><path d="M-34,0 L34,0 L30,5 L-30,5Z" fill="#a8734f"/><rect x="-1.5" y="-50" width="3" height="50" fill="#5b4236"/><path d="M2,-48 L30,-6 L2,-6Z" fill="#fff"/><path d="M-2,-44 L-24,-8 L-2,-8Z" fill="#ffe2d9"/><path d="M2,-48 L11,-35 L2,-35Z" fill="var(--coral)"/></g></g>
</svg>`;
  }

  /* ---------- Aufgabenkarten ---------- */
  function shuffleIdx(n, seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function part(key, p, i, dis) {
    const id = `in-${key}-${i}`, pk = key + '|' + i;
    const lab = p.pre ? `<span class="pl">${esc(p.pre)}</span>` : '';
    if (p.k === 'choice') {
      return `<div class="choices" role="group" aria-label="Antwort auswählen">${shuffleIdx(p.o.length, pk).map((j) => `<button class="opt" id="${id}-${j}" data-act="pick" data-key="${key}" data-i="${i}" data-o="${j}" aria-pressed="${ui.pick[pk] === j}" ${dis ? 'disabled' : ''}>${esc(p.o[j])}</button>`).join('')}</div>`;
    }
    if (p.k === 'order') {
      const seq = ui.ord[pk] || [];
      return `<div class="order"><div class="pool">${p.items.map((t, j) => `<button class="chipb" id="${id}-${j}" data-act="ord" data-key="${key}" data-i="${i}" data-o="${j}" ${seq.includes(j) || dis ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div><div class="seq" aria-live="polite"><span class="pl">Deine Reihenfolge:</span> ${seq.length ? seq.map((j) => `<b>${esc(p.items[j])}</b>`).join('<i>&lt;</i>') : '<em>noch leer</em>'}</div>${!dis && seq.length ? `<button class="ghost small" id="${id}-r" data-act="ordreset" data-key="${key}" data-i="${i}">Zurücksetzen</button>` : ''}</div>`;
    }
    if (p.k === 'text') return `<label class="field col">${lab}<textarea id="${id}" rows="3" ${dis ? 'disabled' : ''}>${esc(ui.val[id] || '')}</textarea></label>`;
    return `<label class="field">${lab}<input id="${id}" class="ans" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(ui.val[id] || '')}" ${dis ? 'disabled' : ''} ${lab ? '' : 'aria-label="Deine Antwort"'}>${p.u ? `<span class="unit">${esc(p.u)}</span>` : ''}</label>`;
  }

  function cardState(key, ctx) {
    if (ctx.t === 'diag') return S.diag.res[ctx.id] ? 'locked' : 'open';
    if (ctx.t === 'train') return S.train[key] ? 'solved' : 'open';
    if (ctx.t === 'miss') return S.miss[ctx.m] && S.miss[ctx.m].ok && S.miss[ctx.m].ok[ctx.i] ? 'solved' : 'open';
    return ui.fb[key] && ui.fb[key].c === 'ok' ? 'solved' : 'open';
  }

  function card(key, task, ctx, num) {
    REG[key] = { task, ctx };
    const st = cardState(key, ctx);
    const tip = task.tip || (ctx.topic ? TOPICS[ctx.topic - 1].tip : '');
    let fb = ui.fb[key];
    if (!fb && st === 'solved') fb = { c: 'ok', msg: ctx.t === 'train' ? `Gelöst ${stars(S.train[key])}` : 'Gelöst', sol: task.sol };
    if (!fb && st === 'locked') { const r = S.diag.res[ctx.id]; fb = { c: r.ok ? 'ok' : 'no', msg: r.ok ? 'Richtig' : r.skip ? 'Übersprungen' : 'Nicht richtig', sol: task.sol }; }
    let btns = '';
    if (st === 'open') {
      btns = `<button class="btn" id="chk-${key}" data-act="check" data-key="${key}">Prüfen</button>`;
      if (ctx.t !== 'diag' && tip && !ui.shown[key + 'tip']) btns += `<button class="ghost" id="tip-${key}" data-act="tip" data-key="${key}">Tipp</button>`;
      if (ctx.t !== 'diag' && (ui.tries[key] || 0) >= 2 && !ui.shown[key + 'sol']) btns += `<button class="ghost" id="sol-${key}" data-act="sol" data-key="${key}">Lösung zeigen</button>`;
    }
    const tipH = ui.shown[key + 'tip'] && st === 'open' ? `<p class="tip"><b>Tipp:</b> ${esc(tip)}</p>` : '';
    const fbH = fb ? `<div class="fb ${fb.c}" role="status"><p>${esc(fb.msg)}</p>${fb.sol ? `<p class="sol"><b>Rechenweg:</b> ${esc(fb.sol)}</p>` : ''}</div>` : '';
    return `<article class="task ${st}" id="card-${key}">${num ? `<span class="num">${esc(num)}</span>` : ''}<p class="q">${esc(task.q)}</p>${task.p.map((p, i) => part(key, p, i, st !== 'open')).join('')}${tipH}${btns ? `<div class="acts">${btns}</div>` : ''}${fbH}</article>`;
  }

  function answerText(task, vals) {
    return task.p.map((p, i) => {
      const v = vals[i];
      if (p.k === 'choice') return v == null ? '' : p.o[v];
      if (p.k === 'order') return (v || []).map((j) => p.items[j]).join(' < ');
      return String(v || '').trim();
    }).join(' | ');
  }

  function check(key) {
    const reg = REG[key];
    if (!reg) return;
    const { task, ctx } = reg;
    const vals = task.p.map((p, i) => (p.k === 'choice' ? ui.pick[key + '|' + i] : p.k === 'order' ? ui.ord[key + '|' + i] : ($(`in-${key}-${i}`) || {}).value));
    const rs = task.p.map((p, i) => checkPart(p, vals[i]));
    const block = rs.find((r) => r.empty || r.bad);
    ui.focus = `chk-${key}`;
    if (block) { ui.fb[key] = { c: 'warn', msg: block.msg || 'Bitte beantworte alle Teile.' }; return render(); }
    const ok = rs.every((r) => r.ok);
    const why = (rs.find((r) => !r.ok && r.msg) || {}).msg || '';
    ui.tries[key] = (ui.tries[key] || 0) + 1;
    const first = ui.tries[key] === 1 && !ui.shown[key + 'sol'];

    if (ctx.t === 'diag') {
      S.diag.res[task.id] = { ok, a: answerText(task, vals) };
      gain(ok ? 10 : 0, ok);
      ui.fb[key] = ok ? { c: 'ok', msg: `${praise()} +10 EP`, sol: task.sol } : { c: 'no', msg: `Nicht richtig. ${why}`.trim(), sol: task.sol };
      ui.focus = 'd-next';
    } else if (!ok) {
      S.streak = 0;
      ui.fb[key] = { c: 'no', msg: `${why || 'Noch nicht richtig.'} ${ui.tries[key] >= 2 ? 'Du kannst dir jetzt die Lösung ansehen.' : 'Versuch es noch einmal.'}` };
    } else if (ctx.t === 'train') {
      const s = ui.shown[key + 'sol'] ? 1 : ui.tries[key] === 1 ? 3 : ui.tries[key] === 2 ? 2 : 1;
      S.train[key] = Math.max(S.train[key] || 0, s);
      gain(first ? 10 : 5, first);
      ui.fb[key] = { c: 'ok', msg: `${praise()} ${stars(s)}  +${first ? 10 : 5} EP`, sol: task.sol };
      ui.after = key;
      if (stufeDone(ctx.topic, ctx.s)) toast(`Stufe ${ctx.s === 's1' ? 1 : 2} geschafft!`);
    } else if (ctx.t === 'gen') {
      S.endless[ctx.topic] = (S.endless[ctx.topic] || 0) + 1;
      gain(first ? 5 : 2, first);
      ui.fb[key] = { c: 'ok', msg: `${praise()} +${first ? 5 : 2} EP`, sol: task.sol };
      ui.focus = 'newgen';
    } else if (ctx.t === 'miss') {
      stepOk(ctx.m, ctx.i, first);
      ui.fb[key] = { c: 'ok', msg: `${praise()} +${first ? 10 : 5} EP`, sol: task.sol };
      ui.after = key;
    }
    badgeCheck();
    save();
    render();
  }

  function stepOk(mid, i, first) {
    const st = S.miss[mid] || (S.miss[mid] = { ok: [], done: false });
    st.ok[i] = true;
    gain(first ? 10 : 5, first);
    const m = MISSIONS[mid - 1];
    if (!st.done && m.steps.every((_, j) => st.ok[j])) { st.done = true; gain(30); toast(`Mission „${m.title}“ geschafft! +30 EP`); }
  }

  /* ---------- Ansichten ---------- */
  const back = (label) => `<a class="back" href="#karte">${esc(label || 'Zur Karte')}</a>`;

  function recommend() {
    if (!diagDone()) {
      const n = Object.keys(S.diag.res).length;
      return n || S.diag.phase === 'tasks'
        ? { k: 'basis', to: '#diagnose', title: `Setze deine Diagnose fort: ${n} von ${DIAG.length} Aufgaben sind geschafft.`, btn: 'Diagnose fortsetzen' }
        : { k: 'basis', to: '#diagnose', title: 'Starte im Basislager. Die Diagnose zeigt dir, was du schon kannst und was du noch üben solltest.', btn: 'Diagnose starten' };
    }
    const order = TOPICS.map((t) => ({ t, s: diagScore(t.id) })).sort((a, b) => a.s - b.s);
    for (const { t, s } of order) {
      const a = amp(s);
      if (a === 'r' && !stufeDone(t.id, 's1')) return { k: t.id, to: `#insel-${t.id}`, tab: 'merk', title: `${t.name}: Deine Ampel ist rot. Lies den Merkkasten und übe Stufe 1.`, btn: t.to };
      if (a !== 'g' && !stufeDone(t.id, 's2')) return { k: t.id, to: `#insel-${t.id}`, tab: 's2', title: `${t.name}: Übe jetzt Stufe 2.`, btn: t.to };
    }
    if (missDone() < MISSIONS.length) return { k: 'leucht', to: '#missionen', title: 'Deine Grundlagen sitzen. Stell dich den Expertenmissionen am Leuchtturm.', btn: 'Zum Leuchtturm' };
    const low = order[0].t;
    return { k: low.id, to: `#insel-${low.id}`, tab: 'endlos', title: 'Alles geschafft! Halte dich mit dem Endlos-Training fit.', btn: low.to };
  }

  const badgeH = (b) => {
    const on = S.badges.includes(b.id);
    return `<li class="badge ${on ? 'on' : ''}" title="${esc(b.d)}"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><text x="26" y="33">${esc(b.n[0])}</text></svg><span>${esc(b.n)}<span class="vh">: ${esc(b.d)}${on ? '' : ' (noch nicht erreicht)'}</span></span></li>`;
  };

  function vMap() {
    const rec = recommend();
    const rows = ST.map((s) => {
      const f = flagOf(s.k);
      const right = typeof s.k === 'number' ? `<span class="st" aria-hidden="true">${stars(isleStars(s.k))}</span>` : s.k === 'leucht' ? `<span class="st">${missDone()}/${MISSIONS.length}</span>` : `<span class="st">${diagDone() ? 'fertig' : Object.keys(S.diag.res).length + '/' + DIAG.length}</span>`;
      return `<li><a href="${s.href}" aria-label="${esc(stationAria(s))}"><span class="dot ${f || (s.k === 'basis' || s.k === 'leucht' ? 'c' : 'u')}" aria-hidden="true"></span><span><b>${esc(s.name)}</b><small>${esc(s.sub)}</small></span>${right}</a></li>`;
    }).join('');
    return `<section class="home">
<div class="mapwrap"><h1 class="vh">Matheinseln – Inselkarte</h1>${mapSVG(rec.k)}<p class="maphint">Tippe eine Insel an. Die Flagge zeigt deine Diagnose-Ampel, die Sterne deinen Trainingsstand.</p></div>
<aside class="side">
<div class="panel next"><h2>Nächster Halt</h2><p>${esc(rec.title)}</p><button class="btn" id="rec" data-act="go" data-to="${rec.to}" data-t="${rec.k}" data-tab="${rec.tab || ''}">${esc(rec.btn)}</button></div>
<nav class="panel route" aria-label="Alle Stationen"><h2>Stationen</h2><ul>${rows}</ul></nav>
<div class="panel"><label class="lab" for="name">Dein Name für die Ergebniskarte</label><input id="name" class="txt" autocomplete="off" value="${esc(S.name)}"></div>
<div class="panel"><h2>Abzeichen</h2><ul class="badges">${BADGES.map(badgeH).join('')}</ul></div>
<details class="panel teach"><summary>Für Lehrkräfte</summary>
<p>Das Spiel folgt dem Arbeitsblatt „Förderkurs Mathe Klasse 8“: Diagnose mit Selbsteinschätzung und Ampel (30 Aufgaben), Training je Thema mit Merkkasten, Stufe 1, Stufe 2 und Endlos-Aufgaben sowie acht Expertenmissionen.</p>
<p>Es gibt keine Anmeldung. Der Fortschritt wird nur im Browser dieses Geräts gespeichert. Nach der Diagnose kopieren die Schülerinnen und Schüler ihre Ergebniskarte und schicken sie Ihnen.</p>
${ui.confirm === 'all' ? `<div class="confirm" role="alert"><p>Wirklich den gesamten Fortschritt auf diesem Gerät löschen?</p><button class="btn" id="resetyes" data-act="resetyes">Ja, löschen</button> <button class="ghost" id="cancel" data-act="cancel">Abbrechen</button></div>` : `<button class="ghost small" id="reset" data-act="reset">Fortschritt löschen</button>`}
</details>
</aside></section>`;
  }

  const stepsBar = (i) => `<ol class="steps" aria-label="Ablauf der Diagnose">${['Selbsteinschätzung', '30 Aufgaben', 'Auswertung'].map((s, j) => `<li class="${j < i ? 'done' : j === i ? 'now' : ''}" ${j === i ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`;

  function vSelf() {
    const n = Object.keys(S.diag.self).length;
    const opts = [[2, 'sicher'], [1, 'teilweise'], [0, 'noch nicht']];
    return `<section class="wrap">${back()}<h1>Basislager: Diagnose</h1>${stepsBar(0)}
<p class="lead">Wie sicher fühlst du dich? Kreuze ehrlich an. Das ist keine Klassenarbeit und wird nicht benotet.</p>
${TOPICS.map((t) => `<fieldset class="selfset"><legend>${esc(t.name)}</legend>${SELF.map((x, i) => (x[0] !== t.id ? '' : `<div class="selfrow"><span id="sl-${i}">Ich kann ${esc(x[1])}</span><div class="seg" role="group" aria-labelledby="sl-${i}">${opts.map(([v, l]) => `<button id="self-${i}-${v}" data-act="self" data-i="${i}" data-v="${v}" aria-pressed="${S.diag.self[i] === v}">${l}</button>`).join('')}</div></div>`)).join('')}</fieldset>`).join('')}
<div class="bar-end"><span class="mute">${n} von ${SELF.length} angekreuzt</span><button class="btn" id="dstart" data-act="dstart" ${n < SELF.length ? 'disabled' : ''}>Weiter zu den Aufgaben</button></div></section>`;
  }

  function vDiagTask() {
    const i = Math.min(S.diag.i, DIAG.length - 1), d = DIAG[i], t = TOPICS[d.t - 1], done = !!S.diag.res[d.id];
    const dots = DIAG.map((x, j) => { const r = S.diag.res[x.id]; return `<li class="${r ? (r.ok ? 'ok' : 'no') : ''} ${j === i ? 'cur' : ''}"></li>`; }).join('');
    return `<section class="wrap narrow">${back('Zur Karte (dein Stand bleibt gespeichert)')}<h1>Basislager: Diagnose</h1>${stepsBar(1)}
<div class="prog"><span>Aufgabe ${i + 1} von ${DIAG.length}</span><span class="chip">${esc(t.name)}</span></div>
<ol class="dots" aria-hidden="true">${dots}</ol>
<p class="mute small-t">Ohne Taschenrechner. Du hast pro Aufgabe einen Versuch.</p>
${card('d-' + d.id, d, { t: 'diag', id: d.id }, 'Aufgabe ' + d.id)}
<div class="bar-end">${done ? `<button class="btn" id="d-next" data-act="dnext">${i === DIAG.length - 1 ? 'Zur Auswertung' : 'Weiter'}</button>` : `<button class="ghost" id="d-skip" data-act="dskip">Überspringen</button>`}</div></section>`;
  }

  function resultText() {
    const total = TOPICS.reduce((a, t) => a + diagScore(t.id), 0);
    const L = ['Matheinseln – Diagnose Förderkurs Mathe Klasse 8', `Name: ${S.name || '—'}`, `Datum: ${new Date().toLocaleDateString('de-DE')}`, `Gesamt: ${total} von ${DIAG.length} Punkten`, ''];
    TOPICS.forEach((t) => { const s = diagScore(t.id), sa = selfAmp(t.id); L.push(`${t.name}: ${s}/6 (${AMPN[amp(s)]})${sa ? `, Selbsteinschätzung: ${AMPN[sa]}` : ''}`); });
    const wrong = DIAG.filter((d) => S.diag.res[d.id] && !S.diag.res[d.id].ok);
    L.push('', 'Falsch oder übersprungen:');
    if (!wrong.length) L.push('keine');
    wrong.forEach((d) => L.push(`${d.id}: ${S.diag.res[d.id].skip ? 'übersprungen' : S.diag.res[d.id].a}`));
    REFL.forEach((q, i) => { if (S.diag.refl[i]) L.push('', q, S.diag.refl[i]); });
    L.push('', `Training: ${TOPICS.map((t) => `${t.name} ${stars(isleStars(t.id))}`).join(' · ')}`, `Expertenmissionen: ${missDone()} von ${MISSIONS.length}`, `Erfahrungspunkte: ${S.xp}`);
    return L.join('\n');
  }

  function vResult() {
    const rank = { r: 0, y: 1, g: 2 };
    const next = { r: ['Merkkasten und Stufe 1', 'merk'], y: ['Stufe 2', 's2'], g: ['Expertenmissionen', ''] };
    const rows = TOPICS.map((t) => ({ t, s: diagScore(t.id), sa: selfAmp(t.id) })).map((r) => Object.assign(r, { a: amp(r.s) }));
    const total = rows.reduce((x, r) => x + r.s, 0);
    const cmp = (r) => (r.sa == null ? '' : rank[r.sa] > rank[r.a] ? 'Du hast dich besser eingeschätzt, als es gelaufen ist.' : rank[r.sa] < rank[r.a] ? 'Du kannst mehr, als du dachtest!' : 'Deine Selbsteinschätzung passt.');
    return `<section class="wrap">${back()}<h1>Deine Auswertung</h1>${stepsBar(2)}
<div class="score"><b>${total}</b><span>von ${DIAG.length} Punkten</span></div>
<div class="res">${rows.map((r) => `<div class="rrow"><div class="rname"><span class="dot ${r.a}" aria-hidden="true"></span><b>${esc(r.t.name)}</b></div><div class="rbar" aria-hidden="true"><i class="${r.a}" style="width:${(r.s / 6) * 100}%"></i></div><div class="rnum">${r.s}/6 · ${AMPN[r.a]}</div><div class="rcmp">${esc(cmp(r))}</div><button class="ghost small" id="go-${r.t.id}" data-act="go" data-to="${r.a === 'g' ? '#missionen' : '#insel-' + r.t.id}" data-t="${r.t.id}" data-tab="${next[r.a][1]}">Weiter: ${esc(next[r.a][0])}</button></div>`).join('')}</div>
<p class="mute">Grün: 5–6 Punkte · Gelb: 3–4 Punkte · Rot: 0–2 Punkte. Beginne mit dem Thema, bei dem du die wenigsten Punkte hast.</p>
<h2>Nachdenken über mein Lernen</h2>
${REFL.map((q, i) => `<label class="field col" for="refl-${i}"><span>${esc(q)}</span><textarea id="refl-${i}" rows="2">${esc(S.diag.refl[i])}</textarea></label>`).join('')}
<div class="bar-end"><button class="btn" id="copy" data-act="copy">Ergebniskarte kopieren</button>${ui.confirm === 'diag' ? '' : `<button class="ghost" id="dreset" data-act="dreset">Diagnose neu starten</button>`}</div>
${ui.confirm === 'diag' ? `<div class="confirm" role="alert"><p>Wirklich neu starten? Deine Diagnose-Antworten werden gelöscht. Training und Missionen bleiben erhalten.</p><button class="btn" id="dresetyes" data-act="dresetyes">Ja, neu starten</button> <button class="ghost" id="cancel" data-act="cancel">Abbrechen</button></div>` : ''}
${ui.copy ? `<label class="field col" for="copytxt"><span>Kopieren hat nicht geklappt. Markiere den Text und kopiere ihn selbst:</span><textarea id="copytxt" rows="12" readonly>${esc(ui.copy)}</textarea></label>` : ''}
</section>`;
  }

  function vIsle(id) {
    const t = TOPICS[id - 1], tr = TRAIN[id], tab = ui.tab[id] || 'merk', f = flagOf(id);
    const tabs = [['merk', 'Merkkasten'], ['s1', `Stufe 1 · ${stufeCount(id, 's1')}/5`], ['s2', `Stufe 2 · ${stufeCount(id, 's2')}/5`], ['endlos', `Endlos · ${S.endless[id] || 0}`]];
    let body;
    if (tab === 'merk') {
      const n = ui.ex[id] || 1;
      body = `<div class="merk"><div class="rules"><h2>Merkkasten</h2><ul>${tr.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>${tr.formula ? `<p class="formula">${esc(tr.formula)}</p>` : ''}</div>
<div class="example"><h2>Musterbeispiel</h2><p class="q">${esc(tr.ex.q)}</p><ol>${tr.ex.steps.slice(0, n).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${n < tr.ex.steps.length ? `<button class="ghost" id="exn" data-act="exnext" data-t="${id}">Nächster Schritt</button>` : `<button class="btn" id="tos1" data-act="tab" data-t="${id}" data-tab="s1">Los geht's mit Stufe 1</button>`}</div></div>`;
    } else if (tab === 's1' || tab === 's2') {
      const done = stufeDone(id, tab);
      body = `<p class="lead">${tab === 's1' ? 'Stufe 1 festigt die Grundlagen.' : 'Stufe 2 verlangt mehr. Schaffst du alle fünf?'} Drei Sterne gibt es für den ersten Versuch.</p><div class="tasks">${tr[tab].map((task, i) => card(tk(id, tab, i), task, { t: 'train', topic: id, s: tab }, 'abcde'[i] + ')')).join('')}</div>
${done ? `<div class="panel donebox"><p><b>Stufe ${tab === 's1' ? 1 : 2} geschafft!</b> ${tab === 's1' ? 'Weiter geht es mit Stufe 2.' : 'Probiere das Endlos-Training oder die Expertenmissionen.'}</p><button class="btn" id="next-${tab}" data-act="${tab === 's1' ? 'tab' : 'go'}" data-t="${id}" data-tab="${tab === 's1' ? 's2' : ''}" data-to="#missionen">${tab === 's1' ? 'Zu Stufe 2' : 'Zum Leuchtturm'}</button></div>` : ''}`;
    } else {
      if (!ui.gen[id]) { ui.gen[id] = gen[id](); ui.genN[id] = (ui.genN[id] || 0) + 1; }
      body = `<p class="lead">Immer neue Aufgaben zu ${esc(t.name)}. Gelöst: <b>${S.endless[id] || 0}</b>. Ab 5 gibt es den dritten Inselstern.</p><div class="tasks one">${card(`g${id}-${ui.genN[id]}`, ui.gen[id], { t: 'gen', topic: id })}</div><div class="bar-end"><button class="ghost" id="newgen" data-act="newgen" data-t="${id}">Neue Aufgabe</button></div>`;
    }
    return `<section class="wrap wide"><header class="ihead"><svg viewBox="-110 -140 220 190" class="ilm" aria-hidden="true">${isleBase(80)}${LM[id]()}</svg><div>${back()}<h1>${esc(t.isle)}</h1><p class="isub">${esc(t.name)} · <span aria-label="${isleStars(id)} von 3 Sternen">${stars(isleStars(id))}</span>${f ? ` · Diagnose: <span class="dot ${f}" aria-hidden="true"></span>${AMPN[f]} (${diagScore(id)}/6)` : ''}</p></div></header>
<div class="tabs" role="group" aria-label="Bereiche der Insel">${tabs.map(([k, l]) => `<button id="tab-${id}-${k}" data-act="tab" data-t="${id}" data-tab="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${body}</section>`;
  }

  function vMissions() {
    return `<section class="wrap wide">${back()}<header class="ihead"><svg viewBox="-110 -150 220 200" class="ilm" aria-hidden="true">${isleBase(64)}${LM.leucht()}</svg><div><h1>Leuchtturm: Expertenmissionen</h1><p class="isub">Begründen, Fehler finden, Sachaufgaben übersetzen. Empfohlen, wenn deine Ampel grün ist – du darfst aber jederzeit hinein.</p></div></header>
<ul class="mgrid">${MISSIONS.map((m) => { const st = S.miss[m.id] || {}; const k = (st.ok || []).filter(Boolean).length; return `<li><a class="mtile ${st.done ? 'done' : ''}" href="#mission-${m.id}"><span class="lvl" aria-label="Schwierigkeit ${m.lvl} von 3">${stars(m.lvl)}</span><b>${esc(m.title)}</b><span>${esc(m.teaser)}</span><small>${st.done ? 'Geschafft' : `${k} von ${m.steps.length} Schritten`}</small></a></li>`; }).join('')}</ul></section>`;
  }

  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const FIX = [0, 2, 4];
  const sumOf = (l) => (l.some((j) => S.sq[j] == null) ? null : l.reduce((a, j) => a + S.sq[j], 0));
  const sqSolved = () => LINES.every((l) => sumOf(l) === 0);

  function square(m, i) {
    const solved = S.miss[m.id] && S.miss[m.id].ok && S.miss[m.id].ok[i];
    const sumH = (l) => { const s = sumOf(l); return `<span class="sum ${s === 0 ? 'ok' : s == null ? '' : 'no'}">${s == null ? '·' : fmt(s)}</span>`; };
    const cell = (j) => `<button class="sqc ${FIX.includes(j) ? 'fix' : ''}" id="sq-${j}" data-act="sqcell" data-j="${j}" ${FIX.includes(j) || solved ? 'disabled' : ''} aria-pressed="${ui.sqSel === j}" aria-label="Feld ${Math.floor(j / 3) + 1}-${(j % 3) + 1}: ${S.sq[j] == null ? 'leer' : fmt(S.sq[j])}">${S.sq[j] == null ? '' : fmt(S.sq[j])}</button>`;
    const grid = [0, 1, 2].map((r) => `${cell(r * 3)}${cell(r * 3 + 1)}${cell(r * 3 + 2)}${sumH(LINES[r])}`).join('') + `${sumH(LINES[3])}${sumH(LINES[4])}${sumH(LINES[5])}<span></span>`;
    const used = S.sq.filter((v) => v != null);
    const pal = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((v) => ![-3, 1, 0].includes(v));
    return `<article class="task ${solved ? 'solved' : 'open'}" id="card-sq"><span class="num">Schritt ${i + 1}</span><p class="q">Tippe ein freies Feld an und wähle eine Zahl. Rechts und unten siehst du die Summen.</p>
<div class="sqwrap"><div class="sq">${grid}</div><p class="diag">Diagonalen: ${sumH(LINES[6])} und ${sumH(LINES[7])}</p></div>
${solved ? `<div class="fb ok" role="status"><p>Gelöst! Jede Zeile, Spalte und Diagonale ergibt 0.</p></div>` : `<div class="pal" role="group" aria-label="Zahl einsetzen">${pal.map((v) => `<button id="sqn-${v}" data-act="sqnum" data-v="${v}" ${used.includes(v) ? 'disabled' : ''}>${fmt(v)}</button>`).join('')}<button class="ghost" id="sqclr" data-act="sqclear">Feld leeren</button></div>${ui.fb.sq ? `<div class="fb ${ui.fb.sq.c}" role="status"><p>${esc(ui.fb.sq.msg)}</p></div>` : ''}`}</article>`;
  }

  function vMission(id) {
    const m = MISSIONS[id - 1], st = S.miss[m.id] || { ok: [] };
    let steps = '';
    for (let i = 0; i < m.steps.length; i++) {
      const s = m.steps[i];
      steps += s.sq ? square(m, i) : card(`m${m.id}-${i}`, s, { t: 'miss', m: m.id, i }, `Schritt ${i + 1}`);
      if (!st.ok[i]) break;
    }
    const nx = MISSIONS[id] ? `<a class="btn" href="#mission-${id + 1}">Nächste Mission: ${esc(MISSIONS[id].title)}</a>` : `<a class="btn" href="#missionen">Zur Übersicht</a>`;
    return `<section class="wrap narrow"><a class="back" href="#missionen">Zu den Missionen</a><h1>${esc(m.title)}</h1><p class="lvl" aria-label="Schwierigkeit ${m.lvl} von 3">${stars(m.lvl)}</p><p class="lead">${esc(m.intro)}</p>
<div class="msteps">${steps}</div>${st.done ? `<div class="panel donebox"><p><b>Mission geschafft!</b></p>${nx}</div>` : ''}</section>`;
  }

  function stats() {
    const lvl = Math.floor(S.xp / 100) + 1, pct = S.xp % 100;
    $('stats').innerHTML = `<div class="stat"><span>Level ${lvl}</span><div class="xp" role="progressbar" aria-label="Erfahrungspunkte bis Level ${lvl + 1}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><small>${S.xp} EP</small></div><div class="stat"><span>Serie ${S.streak}</span><small>Rekord ${S.best}</small></div><div class="stat"><span>${S.badges.length}/${BADGES.length}</span><small>Abzeichen</small></div>`;
  }

  function render() {
    const v = location.hash.slice(1) || 'karte';
    for (const k in REG) delete REG[k];
    let h;
    if (v === 'diagnose') h = S.diag.phase === 'self' ? vSelf() : S.diag.phase === 'tasks' ? vDiagTask() : vResult();
    else if (/^insel-[1-5]$/.test(v)) h = vIsle(+v.slice(6));
    else if (v === 'missionen') h = vMissions();
    else if (/^mission-[1-8]$/.test(v)) h = vMission(+v.slice(8));
    else h = vMap();
    main.innerHTML = h;
    stats();
    let f = ui.focus && $(ui.focus);
    if (ui.after) {
      const c = $('card-' + ui.after);
      let n = c && c.nextElementSibling;
      while (n && !(n.classList.contains('task') && n.classList.contains('open'))) n = n.nextElementSibling;
      const t = n && n.querySelector('input, textarea, .opt, .chipb, .sqc:not(:disabled)');
      if (t) f = t;
      ui.after = null;
    }
    if (f && !f.disabled) f.focus();
    ui.focus = null;
  }

  function copyText(txt) {
    const fail = () => { ui.copy = txt; render(); const a = $('copytxt'); if (a) { a.focus(); a.select(); } };
    try { navigator.clipboard.writeText(txt).then(() => toast('Ergebniskarte kopiert. Füge sie in eine Nachricht an deine Lehrkraft ein.'), fail); } catch (e) { fail(); }
  }

  /* ---------- Ereignisse ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act, k = b.dataset.key, d = b.dataset;
    ui.focus = b.id || null;
    switch (a) {
      case 'check': check(k); return;
      case 'tip': ui.shown[k + 'tip'] = true; break;
      case 'sol': ui.shown[k + 'sol'] = true; ui.fb[k] = { c: 'info', msg: 'So geht es. Gib die Lösung jetzt selbst ein.', sol: REG[k].task.sol }; ui.focus = `chk-${k}`; break;
      case 'pick': ui.pick[k + '|' + d.i] = +d.o; if (ui.fb[k] && ui.fb[k].c === 'warn') delete ui.fb[k]; break;
      case 'ord': (ui.ord[k + '|' + d.i] = ui.ord[k + '|' + d.i] || []).push(+d.o); break;
      case 'ordreset': ui.ord[k + '|' + d.i] = []; break;
      case 'go': if (d.tab) ui.tab[d.t] = d.tab; if (location.hash !== d.to) { location.hash = d.to; return; } break;
      case 'tab': ui.tab[d.t] = d.tab; ui.focus = `tab-${d.t}-${d.tab}`; break;
      case 'exnext': ui.ex[d.t] = (ui.ex[d.t] || 1) + 1; break;
      case 'newgen': ui.gen[d.t] = null; ui.focus = null; ui.after = null; render(); { const x = document.querySelector('.tasks.one input, .tasks.one .opt'); if (x) x.focus(); } return;
      case 'self': S.diag.self[d.i] = +d.v; save(); break;
      case 'dstart': S.diag.phase = 'tasks'; save(); ui.focus = null; render(); window.scrollTo(0, 0); { const x = document.querySelector('.task input, .task .opt, .task .chipb'); if (x) x.focus(); } return;
      case 'dskip': { const dd = DIAG[S.diag.i]; S.diag.res[dd.id] = { ok: false, skip: true }; S.streak = 0; save(); ui.focus = 'd-next'; break; }
      case 'dnext':
        S.diag.i++;
        if (S.diag.i >= DIAG.length) { S.diag.phase = 'done'; S.diag.i = DIAG.length - 1; badgeCheck(); }
        save(); ui.focus = null; render(); window.scrollTo(0, 0);
        { const x = document.querySelector('.task.open input, .task.open .opt, .task.open .chipb') || $('copy'); if (x) x.focus({ preventScroll: true }); }
        return;
      case 'dreset': ui.confirm = 'diag'; ui.focus = 'cancel'; break;
      case 'dresetyes': S.diag = fresh().diag; ui.confirm = ''; Object.keys(ui.fb).filter((x) => x.startsWith('d-')).forEach((x) => delete ui.fb[x]); save(); ui.focus = null; break;
      case 'reset': ui.confirm = 'all'; ui.focus = 'cancel'; break;
      case 'resetyes': S = fresh(); Object.assign(ui, { val: {}, pick: {}, ord: {}, fb: {}, tries: {}, shown: {}, gen: {}, confirm: '' }); save(); toast('Fortschritt gelöscht.'); break;
      case 'cancel': ui.confirm = ''; ui.focus = null; break;
      case 'copy': copyText(resultText()); return;
      case 'sqcell': ui.sqSel = +d.j; delete ui.fb.sq; break;
      case 'sqclear': if (ui.sqSel != null) S.sq[ui.sqSel] = null; save(); break;
      case 'sqnum': {
        if (ui.sqSel == null) { ui.fb.sq = { c: 'warn', msg: 'Tippe zuerst ein freies Feld an.' }; break; }
        S.sq[ui.sqSel] = +d.v;
        ui.focus = 'sq-' + ui.sqSel;
        if (S.sq.every((x) => x != null)) {
          if (sqSolved()) { stepOk(7, 0, true); delete ui.fb.sq; ui.sqSel = null; badgeCheck(); ui.after = 'sq'; }
          else ui.fb.sq = { c: 'no', msg: 'Alle Felder sind voll, aber nicht jede Summe ist 0. Tipp: Gegenüber der Mitte stehen immer Gegenzahlen.' };
        } else {
          const free = [...Array(9).keys()].find((j) => S.sq[j] == null);
          ui.sqSel = free;
          ui.focus = 'sq-' + free;
        }
        save();
        break;
      }
      default: return;
    }
    render();
  });

  document.addEventListener('input', (e) => {
    const el = e.target, id = el.id;
    if (!id) return;
    if (id.startsWith('in-')) ui.val[id] = el.value;
    else if (id === 'name') { S.name = el.value; save(); }
    else if (id.startsWith('refl-')) { S.diag.refl[+id.slice(5)] = el.value; save(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('input.ans')) {
      e.preventDefault();
      const c = e.target.closest('.task');
      if (c) check(c.id.slice(5));
    }
  });

  window.addEventListener('hashchange', () => {
    ui.focus = null; ui.confirm = ''; ui.copy = '';
    render();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  });

  function start(d) {
    load(d);
    try { if (window.claude && window.claude.hot) window.claude.hot.snapshot(() => S); } catch (e) { /* nur in der Vorschau */ }
    render();
  }
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
  else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
}
