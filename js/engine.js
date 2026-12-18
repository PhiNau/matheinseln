/* Matheinseln – Antwortprüfung und Aufgabengeneratoren.
   Läuft im Browser (window.MI) und zum Testen in Node (globalThis.MI). */
(function (g) {
  'use strict';

  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const UNITS = /(\s*(€|%|°c|°|cm²|cm|m²|m|kg|g|l|liter|jahre|minuten|min|euro|prozent|grad))+\.?$/;

  const clean = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/[−–—]/g, '-');

  /* Zahl lesen: ganze Zahl, Dezimalzahl (Komma oder Punkt), Bruch, gemischte Zahl.
     "x = 8", Einheiten wie € oder % und Klammern um die Zahl werden ignoriert. */
  function parseNum(raw) {
    let s = clean(raw).replace(/\s+/g, ' ');
    if (s.includes('=')) s = s.slice(s.lastIndexOf('=') + 1).trim();
    s = s.replace(UNITS, '').trim().replace(/^\((.*)\)$/, '$1').trim();
    s = s.replace(/\s*\/\s*/g, '/').replace(/^\+\s*/, '').replace(/^-\s+/, '-');
    let m = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/);
    if (m) {
      const sg = m[1] ? -1 : 1, w = +m[2], n = +m[3], d = +m[4];
      if (!d) return null;
      return { v: sg * (w + n / d), n: sg * (w * d + n), d };
    }
    m = s.match(/^(-?\d+)\/(-?\d+)$/);
    if (m) {
      let n = +m[1], d = +m[2];
      if (!d) return null;
      if (d < 0) { n = -n; d = -d; }
      return { v: n / d, n, d };
    }
    if (/^-?(\d+([.,]\d+)?|[.,]\d+)$/.test(s)) {
      const v = Number(s.replace(',', '.'));
      return Number.isInteger(v) ? { v, n: v, d: 1 } : { v, dec: true };
    }
    return null;
  }

  /* Terme als Polynome: Map von Monom-Schlüssel ("a1b1", "" = Konstante) auf Koeffizient. */
  const key = (pw) => Object.keys(pw).filter((v) => pw[v]).sort().map((v) => v + pw[v]).join('');
  const unkey = (k) => { const pw = {}; k.replace(/([a-z])(\d+)/g, (_, v, p) => { pw[v] = +p; }); return pw; };
  const C = (n) => new Map([['', n]]);
  const V = (x) => new Map([[x + '1', 1]]);
  function tidy(R) { for (const [k, c] of R) if (Math.abs(c) < 1e-12) R.delete(k); return R; }
  function add(A, B, s) { const R = new Map(A); for (const [k, c] of B) R.set(k, (R.get(k) || 0) + s * c); return tidy(R); }
  function mul(A, B) {
    const R = new Map();
    for (const [ka, ca] of A) for (const [kb, cb] of B) {
      const pw = unkey(ka);
      for (const [v, p] of Object.entries(unkey(kb))) pw[v] = (pw[v] || 0) + p;
      const k = key(pw);
      R.set(k, (R.get(k) || 0) + ca * cb);
    }
    return tidy(R);
  }
  const constOf = (A) => ([...A.keys()].some((k) => k !== '') ? null : (A.get('') || 0));
  function polyEq(A, B) {
    for (const k of new Set([...A.keys(), ...B.keys()])) if (Math.abs((A.get(k) || 0) - (B.get(k) || 0)) > 1e-9) return false;
    return true;
  }
  const termCount = (A) => [...A.values()].filter((c) => Math.abs(c) > 1e-12).length;

  function normExpr(raw) {
    let s = clean(raw).replace(/[·×⋅∙*]/g, '*').replace(/:/g, '/').replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/\s+/g, '').replace(/,/g, '.');
    if (s.includes('=')) s = s.slice(s.lastIndexOf('=') + 1);
    return s;
  }

  function tokens(s) {
    const T = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) {
        let j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        const v = Number(s.slice(i, j));
        if (isNaN(v)) throw new Error('Zahl');
        T.push({ t: 'n', v });
        i = j;
      } else if (/[a-z]/.test(c)) { T.push({ t: 'x', v: c }); i++; }
      else if ('+-*/^()'.includes(c)) { T.push({ t: 'o', v: c }); i++; }
      else throw new Error('Zeichen');
    }
    return T;
  }

  function parseExpr(raw) {
    const s = normExpr(raw);
    if (!s) return null;
    let T, i = 0;
    try { T = tokens(s); } catch (e) { return null; }
    const isOp = (v) => T[i] && T[i].t === 'o' && T[i].v === v;
    function expr() {
      let r = term();
      while (isOp('+') || isOp('-')) { const op = T[i++].v; r = add(r, term(), op === '+' ? 1 : -1); }
      return r;
    }
    function term() {
      let r = unary();
      for (;;) {
        if (isOp('*') || isOp('/')) {
          const op = T[i++].v, u = unary();
          if (op === '*') r = mul(r, u);
          else { const c = constOf(u); if (c === null || c === 0) throw new Error('Division'); r = mul(r, C(1 / c)); }
        } else if (T[i] && (T[i].t !== 'o' || T[i].v === '(')) r = mul(r, power());
        else break;
      }
      return r;
    }
    function unary() {
      if (isOp('-')) { i++; return mul(C(-1), unary()); }
      if (isOp('+')) { i++; return unary(); }
      return power();
    }
    function power() {
      let b = atom();
      if (isOp('^')) {
        i++;
        const e = constOf(unary());
        if (e === null || e < 0 || e > 8 || !Number.isInteger(e)) throw new Error('Potenz');
        let r = C(1);
        for (let k = 0; k < e; k++) r = mul(r, b);
        b = r;
      }
      return b;
    }
    function atom() {
      const t = T[i++];
      if (!t) throw new Error('Ende');
      if (t.t === 'n') return C(t.v);
      if (t.t === 'x') return V(t.v);
      if (t.v === '(') { const r = expr(); if (!isOp(')')) throw new Error('Klammer'); i++; return r; }
      throw new Error('Token');
    }
    try {
      const poly = expr();
      return i === T.length ? { poly, s } : null;
    } catch (e) { return null; }
  }

  /* Fertig vereinfacht: keine Klammern, kein Malpunkt, jedes Glied höchstens einmal. */
  function isSimplified(s, poly) {
    if (/[()*\/]/.test(s)) return false;
    const parts = s.replace(/^[+-]/, '').split(/[+-]/);
    if (parts.some((p) => p === '' || !/^(\d+(\.\d+)?)?([a-z](\^\d+)?)*$/.test(p))) return false;
    if (parts.some((p) => { const v = p.match(/[a-z]/g) || []; return new Set(v).size !== v.length; })) return false;
    return parts.length === Math.max(termCount(poly), 1);
  }

  const near = (a, b, t) => Math.abs(a - b) <= t;
  const mis = (p, test) => { const hit = (p.m || []).find(([m]) => { try { return test(m); } catch (e) { return false; } }); return hit ? hit[1] : ''; };

  /* Prüft einen Aufgabenteil. Ergebnis: {ok} oder {ok:false,msg} oder {empty|bad,msg} (zählt nicht als Versuch). */
  function checkPart(p, val) {
    if (p.k === 'choice') return val == null ? { empty: true, msg: 'Wähle eine Antwort aus.' } : { ok: p.a < 0 || val === p.a };
    if (p.k === 'order') {
      if (!val || val.length < p.items.length) return { empty: true, msg: 'Tippe alle Zahlen der Reihe nach an.' };
      if (val.every((x, i) => x === p.a[i])) return { ok: true };
      return { ok: false, msg: mis(p, (m) => m.every((x, i) => x === val[i])) };
    }
    if (p.k === 'text') return String(val || '').trim().length >= 10 ? { ok: true } : { empty: true, msg: 'Schreibe mindestens einen ganzen Satz.' };
    const s = String(val == null ? '' : val).trim();
    if (!s) return { empty: true, msg: 'Bitte gib eine Antwort ein.' };
    if (p.k === 'num') {
      const r = parseNum(s);
      if (!r) return { bad: true, msg: 'Das kann ich nicht als Zahl lesen. So geht es: −13 oder 0,375 oder 3/4.' };
      if (near(r.v, p.a, p.tol || 1e-6)) return { ok: true };
      return { ok: false, msg: mis(p, (m) => near(r.v, m, Math.max(0.006, Math.abs(m) * 0.002))) };
    }
    if (p.k === 'frac') {
      const r = parseNum(s);
      if (!r) return { bad: true, msg: 'Das kann ich nicht als Bruch lesen. So geht es: 3/4 oder 2 1/6.' };
      if (r.dec) return { bad: true, msg: 'Gib das Ergebnis als Bruch an, zum Beispiel 3/4.' };
      if (near(r.v, p.a[0] / p.a[1], 1e-9)) {
        return gcd(r.n, r.d) === 1 ? { ok: true } : { ok: false, msg: 'Der Wert stimmt, aber du kannst noch weiter kürzen.' };
      }
      return { ok: false, msg: mis(p, (m) => near(r.v, m[0] / m[1], 1e-9)) };
    }
    if (p.k === 'expr') {
      const r = parseExpr(s);
      if (!r) return { bad: true, msg: 'Diesen Term kann ich nicht lesen. Schreibe zum Beispiel 5x − 3 oder 12ab.' };
      if (polyEq(r.poly, parseExpr(p.a).poly)) {
        if (p.simp && !isSimplified(r.s, r.poly)) return { ok: false, msg: 'Der Term ist gleichwertig, aber noch nicht fertig vereinfacht. Schreibe ihn ohne Klammern und Malpunkt.' };
        return { ok: true };
      }
      return { ok: false, msg: mis(p, (m) => polyEq(r.poly, parseExpr(m).poly)) };
    }
    return { bad: true, msg: 'Unbekannter Aufgabentyp.' };
  }

  /* Darstellung */
  const fmt = (v) => String(Math.round(v * 10000) / 10000).replace('.', ',').replace('-', '−');
  const par = (n) => (n < 0 ? `(${fmt(n)})` : fmt(n));
  const fr = (n, d) => `${fmt(n)}/${d}`;
  const lin = (terms) => terms.map(([c, v], i) => {
    const a = Math.abs(c), body = (v && a === 1 ? '' : fmt(a)) + v;
    if (i === 0) return (c < 0 ? '−' : '') + body;
    return (c < 0 ? ' − ' : ' + ') + body;
  }).join('');

  /* Generatoren für das Endlos-Training */
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nz = (a, b) => { let n; do n = R(a, b); while (!n); return n; };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const coprime = (d) => { let n; do n = R(1, d - 1); while (gcd(n, d) !== 1); return n; };
  const red = (n, d) => { const k = gcd(n, d) || 1; return [n / k, d / k]; };

  const gen = {
    1() {
      const op = pick(['+', '−', '·', ':']);
      let a, b, r;
      const nz2 = () => { let k; do k = nz(-9, 9); while (Math.abs(k) < 2); return k; };
      if (op === ':') { b = nz2(); r = nz(-12, 12); a = b * r; }
      else if (op === '·') { a = nz(-12, 12); b = nz2(); r = a * b; }
      else { a = nz(-20, 20); b = nz(-15, 15); r = op === '+' ? a + b : a - b; }
      const q = `${fmt(a)} ${op} ${par(b)}`;
      return { q: `${q} =`, p: [{ k: 'num', a: r }], sol: `${q} = ${fmt(r)}` };
    },
    2() {
      const t = pick(['k', '+', '−', '·', ':']);
      if (t === 'k') {
        const d = R(3, 10), n = coprime(d), k = R(2, 6);
        return { q: `Kürze vollständig: ${n * k}/${d * k}`, p: [{ k: 'frac', a: [n, d] }], sol: `Zähler und Nenner durch ${k} teilen: ${n}/${d}` };
      }
      const D = [2, 3, 4, 5, 6, 8, 10, 12];
      let d1 = pick(D), d2 = pick(D), n1 = coprime(d1), n2 = coprime(d2);
      if (t === '−' && n1 / d1 <= n2 / d2) {
        [n1, d1, n2, d2] = [n2, d2, n1, d1];
        if (n1 / d1 === n2 / d2) return gen[2]();
      }
      let N, Dd, sol;
      if (t === '+' || t === '−') {
        const L = lcm(d1, d2), a = n1 * L / d1, b = n2 * L / d2;
        N = t === '+' ? a + b : a - b; Dd = L;
        sol = `${fr(a, L)} ${t} ${fr(b, L)} = ${fr(N, L)}`;
      } else if (t === '·') {
        N = n1 * n2; Dd = d1 * d2;
        sol = `Zähler mal Zähler, Nenner mal Nenner: ${fr(N, Dd)}`;
      } else {
        N = n1 * d2; Dd = d1 * n2;
        sol = `Mit dem Kehrwert malnehmen: ${fr(n1, d1)} · ${fr(d2, n2)} = ${fr(N, Dd)}`;
      }
      const [rn, rd] = red(N, Dd);
      if (rn !== N) sol += ` = ${fr(rn, rd)}`;
      return { q: `${fr(n1, d1)} ${t} ${fr(n2, d2)} = (vollständig gekürzt)`, p: [{ k: 'frac', a: [rn, rd] }], sol };
    },
    3() {
      const t = pick(['W', 'p', 'G', 'rab', 'auf']);
      const G = pick([40, 60, 80, 120, 200, 240, 300, 400, 500]), p = pick([5, 10, 20, 25, 30, 40, 50, 75]), W = G * p / 100;
      if (t === 'W') return { q: `Wie viel sind ${p} % von ${G} €?`, p: [{ k: 'num', a: W, u: '€' }], sol: `1 % = ${fmt(G / 100)} €, also ${p} % = ${fmt(W)} €` };
      if (t === 'p') return { q: `${fmt(W)} von ${G} Losen sind Gewinne. Wie viel Prozent sind das?`, p: [{ k: 'num', a: p, u: '%' }], sol: `${fmt(W)} : ${G} = ${fmt(W / G)} = ${p} %` };
      if (t === 'G') return { q: `${p} % einer Ladung sind ${fmt(W)} kg. Wie schwer ist die ganze Ladung?`, p: [{ k: 'num', a: G, u: 'kg' }], sol: `1 % = ${fmt(W / p)} kg, also 100 % = ${G} kg` };
      const P = pick([20, 40, 60, 80, 120, 150, 200]);
      if (t === 'rab') {
        const q = pick([10, 20, 25, 30, 50]), n = P * (100 - q) / 100;
        return { q: `Ein Rucksack kostet ${P} €. Er wird um ${q} % reduziert. Wie viel kostet er jetzt?`, p: [{ k: 'num', a: n, u: '€' }], sol: `Es bleiben ${100 - q} %: ${P} € · ${fmt((100 - q) / 100)} = ${fmt(n)} €` };
      }
      const q = pick([5, 10, 20, 25, 50]), n = P * (100 + q) / 100;
      return { q: `Ein Ticket kostet ${P} €. Der Preis steigt um ${q} %. Wie viel kostet es jetzt?`, p: [{ k: 'num', a: n, u: '€' }], sol: `Neu sind es ${100 + q} %: ${P} € · ${fmt((100 + q) / 100)} = ${fmt(n)} €` };
    },
    4() {
      if (Math.random() < 0.5) {
        const a = nz(-9, 9), c = nz(-9, 9), b = nz(-12, 12), d = nz(-12, 12);
        if (a + c === 0) return gen[4]();
        const q = lin([[a, 'x'], [b, ''], [c, 'x'], [d, '']]);
        const ans = b + d ? lin([[a + c, 'x'], [b + d, '']]) : lin([[a + c, 'x']]);
        return { q: `Vereinfache: ${q}`, p: [{ k: 'expr', a: ans, simp: true }], sol: `x-Glieder: ${fmt(a)} + ${par(c)} = ${fmt(a + c)}; Zahlen: ${fmt(b)} + ${par(d)} = ${fmt(b + d)}. Ergebnis: ${ans}` };
      }
      let k; do k = nz(-6, 6); while (Math.abs(k) < 2);
      const m = R(1, 5), n = nz(-9, 9);
      const ans = lin([[k * m, 'x'], [k * n, '']]);
      return { q: `Multipliziere aus: ${fmt(k)}(${lin([[m, 'x'], [n, '']])})`, p: [{ k: 'expr', a: ans, simp: true }], sol: `${fmt(k)} · ${m === 1 ? 'x' : m + 'x'} = ${lin([[k * m, 'x']])} und ${fmt(k)} · ${par(n)} = ${fmt(k * n)}. Ergebnis: ${ans}` };
    },
    5() {
      const x = nz(-9, 9), a = R(2, 8);
      let c = R(1, 7);
      if (c === a) c = a + 1;
      const b = nz(-15, 15), d = a * x + b - c * x, e = a - c;
      const right = d ? lin([[c, 'x'], [d, '']]) : lin([[c, 'x']]);
      const sol = `| − ${c === 1 ? '' : c}x → ${lin([[e, 'x'], [b, '']])} = ${fmt(d)}  | ${b < 0 ? '+' : '−'} ${Math.abs(b)} → ${lin([[e, 'x']])} = ${fmt(d - b)}  | : ${par(e)} → x = ${fmt(x)}`;
      return { q: `Löse: ${lin([[a, 'x'], [b, '']])} = ${right}`, p: [{ k: 'num', a: x, pre: 'x =' }], sol };
    },
  };

  g.MI = { parseNum, parseExpr, polyEq, isSimplified, checkPart, gen, fmt, lin };
})(typeof window !== 'undefined' ? window : globalThis);
