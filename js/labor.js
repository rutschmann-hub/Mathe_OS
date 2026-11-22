// Ausprobieren: eigene Funktion eingeben und Steigung, Monotonie oder Krümmung am Graphen erkunden.
// Im Thema einschalten mit  labor: { f: 'x^3-3x' }

// Term wie im Taschenrechner → JS-Funktion mit LaTeX-Darstellung (f.tex).
// Erlaubt: + - * / ^ ( ), 2x, 0,5x, x², sin cos tan √ sqrt root(n)(x) ln exp abs, pi, e und den Parameter a (Wert aus par.a)
// Knoten: { f: Funktion, t: LaTeX, p: Rang (1 Summe, 2 Produkt, 3 Vorzeichen, 4 Potenz, 5 Atom), i: Inhalt einer Klammer }
function termFunktion(text, par = { a: 1 }) {
  const s = text.replace(/^\s*(f\s*\(\s*x\s*\)|y)\s*=/i, '').replace(/−/g, '-').replace(/[·×]/g, '*')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/,/g, '.').toLowerCase();
  const woerter = ['sqrt', 'root', 'sin', 'cos', 'tan', 'exp', 'ln', 'abs', 'pi', 'π', '√', 'x', 'e', 'a'];
  const tok = [];
  for (let i = 0; i < s.length;) {
    if (/\s/.test(s[i])) { i++; continue; }
    const z = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (z) { tok.push(+z[0]); i += z[0].length; continue; }
    const w = woerter.find(w => s.startsWith(w, i));
    if (w) { tok.push(w); i += w.length; continue; }
    if ('+-*/^()'.includes(s[i])) { tok.push(s[i++]); continue; }
    throw `Unbekanntes Zeichen „${s[i]}“`;
  }
  const F = {
    sin: [Math.sin, a => `\\sin${a.i ? a.t : ' ' + a.t}`], cos: [Math.cos, a => `\\cos${a.i ? a.t : ' ' + a.t}`],
    tan: [Math.tan, a => `\\tan${a.i ? a.t : ' ' + a.t}`], ln: [Math.log, a => `\\ln${a.i ? a.t : ' ' + a.t}`],
    sqrt: [Math.sqrt, a => `\\sqrt{${(a.i || a).t}}`], '√': [Math.sqrt, a => `\\sqrt{${(a.i || a).t}}`],
    exp: [Math.exp, a => `e^{${(a.i || a).t}}`], abs: [Math.abs, a => `\\left|${(a.i || a).t}\\right|`],
  };
  const kl = (a, r) => a.p < r ? `\\left(${a.t}\\right)` : a.t;
  let p = 0;
  const nimm = t => tok[p] === t && ++p;
  function summe() {
    let a = produkt();
    for (;;) {
      const l = a;
      if (nimm('+')) { const r = produkt(); a = { f: x => l.f(x) + r.f(x), t: `${l.t} + ${r.p === 3 ? kl(r, 4) : r.t}`, p: 1 }; }
      else if (nimm('-')) { const r = produkt(); a = { f: x => l.f(x) - r.f(x), t: `${l.t} - ${r.p === 3 ? kl(r, 4) : kl(r, 2)}`, p: 1 }; }
      else return a;
    }
  }
  function produkt() {
    let a = vorzeichen();
    for (;;) {
      const l = a, t = tok[p];
      // 2x und 2·3: Malpunkt nur zwischen Zahlen bzw. bei ausdrücklichem * ohne Zahl davor
      const mal = (r, explizit) => /^[\d-]/.test(r.t) || (explizit && !/^\d/.test(l.t)) ? ' \\cdot ' : '';
      if (nimm('*')) { const r = vorzeichen(); a = { f: x => l.f(x) * r.f(x), t: kl(l, 2) + mal(r, true) + kl(r, 4), p: 2 }; }
      else if (nimm('/')) { const r = vorzeichen(); a = { f: x => l.f(x) / r.f(x), t: `\\frac{${(l.i || l).t}}{${(r.i || r).t}}`, p: 2 }; }
      else if (t !== undefined && !'+-*/^)'.includes(t)) { const r = potenz(); a = { f: x => l.f(x) * r.f(x), t: kl(l, 2) + mal(r) + kl(r, 4), p: 2 }; } // 2x, 3(x+1), x sin(x)
      else return a;
    }
  }
  function vorzeichen() {
    if (nimm('-')) { const a = vorzeichen(); return { f: x => -a.f(x), t: '-' + kl(a, 2), p: 3 }; }
    nimm('+');
    return potenz();
  }
  function potenz() {
    const b = atom();
    if (nimm('^')) { const e = vorzeichen(); return { f: x => Math.pow(b.f(x), e.f(x)), t: `${kl(b, 5)}^{${(e.i || e).t}}`, p: 4 }; }
    return b;
  }
  function atom() {
    const t = tok[p++];
    if (typeof t === 'number') return { f: () => t, t: String(t).replace('.', '{,}'), p: 5 };
    if (t === 'x') return { f: x => x, t: 'x', p: 5 };
    if (t === 'pi' || t === 'π') return { f: () => Math.PI, t: '\\pi', p: 5 };
    if (t === 'e') return { f: () => Math.E, t: 'e', p: 5 };
    if (t === 'a') return { f: () => par.a, t: 'a', p: 5 };
    if (t === '(') { const a = summe(); if (!nimm(')')) throw 'Klammer „)“ fehlt'; return { f: a.f, t: `\\left(${a.t}\\right)`, p: 5, i: a }; }
    if (F[t]) { const [g, tex] = F[t], a = atom(); return { f: x => g(a.f(x)), t: tex(a), p: 5 }; }
    // n-te Wurzel root(n)(x); bei ungeradem n auch für negative x
    if (t === 'root') { const n = atom(), a = atom(); return { f: x => { const k = n.f(x), v = a.f(x); return v < 0 && k % 2 === 1 ? -Math.pow(-v, 1 / k) : Math.pow(v, 1 / k); }, t: `\\sqrt[${(n.i || n).t}]{${(a.i || a).t}}`, p: 5 }; }
    throw t === undefined ? 'Term unvollständig' : `„${t}“ an dieser Stelle unerwartet`;
  }
  const a = summe();
  if (p < tok.length) throw `„${tok[p]}“ an dieser Stelle unerwartet`;
  const f = a.f;
  f.tex = a.t;
  f.hatA = tok.includes('a');
  return f;
}

const LABOR_MODI = { steigung: 'Steigung', sekante: 'Sekante', normale: 'Normale', nullstellen: 'Nullstellen', monotonie: 'Monotonie', kruemmung: 'Krümmung', ableitung: 'Ableitung', ableiten: 'Grafisch ableiten' };
// Diese Ansichten stehen für sich allein, die übrigen lassen sich kombinieren
const LABOR_ALLEIN = ['ableitung', 'ableiten'];
// Zusätzliche Graphen unter f, zu jeder Ansicht
const LABOR_ZUSATZ = { f1: 'Graph von f′', f2: 'Graph von f″' };
const labModiName = (modi, zusatz) => [...modi.split(' ').filter(Boolean).map(m => LABOR_MODI[m]),
  ...zusatz.split(' ').filter(Boolean).map(z => LABOR_ZUSATZ[z])].join(', ') || 'keine';
const LABOR_ART = {
  monotonie: { 1: 'streng monoton steigend', '-1': 'streng monoton fallend', 0: 'konstant' },
  kruemmung: { 1: 'linksgekrümmt', '-1': 'rechtsgekrümmt', 0: 'nicht gekrümmt (Gerade)' },
};

// Standardbeispiele
const LABOR_BSP = {
  'Ganzrationale Funktionen': ['x^2', '-x^2+4x', 'x^3', 'x^3-3x', '-x^3+3x^2', '0,25x^4-2x^2', '0,5(x-1)^2(x+2)'],
  'Bruch und Wurzel': ['1/x', '1/x^2', '√x'],
  'Trigonometrische Funktionen': ['sin(x)', 'cos(x)', '2sin(x)', 'sin(2x)'],
  'Exponentialfunktionen (ab Kapitel II)': ['e^x', 'e^(-x)', '2e^(0,5x)', 'e^x-x', 'x e^x', 'e^(-x^2)'],
  'Mit Parameter a': ['ax^3-3x', 'x^3-ax^2', '0,25x^4-ax^2', 'a sin(x)'],
};
// Formel-Eingabefeld (MathLive, lokal in vendor/mathlive, Schriften von dort): ohne Töne
if (window.MathfieldElement) MathfieldElement.soundsDirectory = null;
// Eingabe als Text für termFunktion, z. B. x^3-3x oder sqrt(x)
const labTerm = () => $('#labF').getValue('ascii-math');

function laborSek({ f }) {
  // Anfangszustand aus der Adresse, z. B. labor.html?f=x^3-3x&ansicht=ableitung&w=5 (erzeugt von „Link kopieren“)
  const q = new URLSearchParams(location.search), zahl = (n, d) => q.get(n) && isFinite(q.get(n)) ? +q.get(n) : d;
  try { termFunktion(q.get('f') || ''); f = q.get('f'); } catch (e) { /* kein oder ungültiger Term: Startfunktion des Themas */ }
  const gew = (q.get('ansicht') || '').split(',').filter(m => LABOR_MODI[m]);
  const modi = gew.find(m => LABOR_ALLEIN.includes(m)) || gew.join(' ');
  const zusatz = (q.get('zusatz') || '').split(',').filter(z => LABOR_ZUSATZ[z]).join(' ');
  const w = Math.min(10, Math.max(1, zahl('w', 10))), a = Math.min(5, Math.max(-5, zahl('a', 1)));
  const neben = q.get('neben') === '1';
  const an = (liste, x) => liste.split(' ').includes(x) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"';
  return `<section class="sec lab-sec"><h2><span class="sym" data-sym="labor" aria-hidden="true"></span>Ausprobieren</h2><p>Funktion eingeben, Ansichten an- oder abwählen und den Punkt mit dem Schieberegler oder direkt im Graphen bewegen.</p>
    <div class="labor" id="labor" data-modi="${modi}" data-zusatz="${zusatz}" data-w="${w}" data-weg="new" data-schritt="1" data-neben="${neben ? 'an' : ''}">
      <div class="lab-kopf"><div class="lab-f">\\(f(x) =\\)<math-field id="labF" math-virtual-keyboard-policy="auto">${termFunktion(f).tex}</math-field></div>
      <div class="lab-leiste"><details class="lab-bsp"><summary>Beispiele</summary><div class="lab-bsp-liste">
        ${Object.entries(LABOR_BSP).map(([g, l]) => `<div class="lab-gruppe">${g}</div><div class="lab-kacheln">${l.map(t => `<button data-f="${t}">\\(${termFunktion(t).tex}\\)</button>`).join('')}</div>`).join('')}</div></details></div></div>
      <div class="lab-seite"><div class="lab-titel">Ansichten</div>
      <details class="lab-menu"><summary>Ansichten: <span id="labModiText">${labModiName(modi, zusatz)}</span></summary>
        <div class="lab-menu-liste">${Object.entries(LABOR_MODI).map(([m, n]) => (m === LABOR_ALLEIN[0] ? '<hr><div class="lab-menu-hinweis">einzeln</div>' : '')
          + `<button data-modus="${m}"${an(modi, m)}>${n}</button>`).join('')}
          <hr><div class="lab-menu-hinweis">zusätzlich darunter</div>
          ${Object.entries(LABOR_ZUSATZ).map(([z, n]) => `<button data-zusatz="${z}"${an(zusatz, z)}>${n}</button>`).join('')}</div></details>
      <label class="lab-regler"><span>Ausschnitt</span><input type="range" id="labW" min="1" max="10" step="0.5" value="${w}"><span id="labWText"></span></label>
      <label class="lab-regler lab-a" hidden><span>Parameter <i>a</i></span><input type="range" id="labA" min="-5" max="5" step="0.1" value="${a}"><span id="labAText">a = ${labZahl(a)}</span></label>
      <label class="lab-regler lab-h"><span>Abstand <i>h</i></span><input type="range" id="labH" min="-3" max="3" step="0.05" value="1"><span id="labHText">h = 1</span></label>
      <div class="stufen lab-weg"><button data-weg="new" class="on">Markante Stellen (NEW)</button><button data-weg="regler">Mit Schieberegler</button>
        <table class="lab-new"><tr><th><i>f</i></th><td>N</td><td class="e">E</td><td class="w">W</td><td></td></tr>
          <tr><th><i>f′</i></th><td></td><td class="e">N</td><td class="w">E</td><td>W</td></tr></table></div>
      <div class="stufen lab-schritte">${['Stellen markieren', 'Übertragen', 'f′ zeichnen'].map((t, i) => `<button data-schritt="${i + 1}" class="${i ? '' : 'on'}">${i + 1} · ${t}</button>`).join('')}</div>
      <div class="stufen lab-ableitung"><button data-aktion="setzen">● Punkt setzen</button><button data-aktion="abspielen">▶ Abspielen</button><button data-aktion="loeschen">Spur löschen</button>
        <button data-schalter="raten" aria-pressed="false">Erst raten</button><button data-schalter="voll" aria-pressed="false">Ganzen Verlauf von f′ zeigen</button></div>
      <div class="lab-fuss"><button data-aktion="vollbild">⛶ Vollbild</button><button data-schalter="neben"${neben ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>◫ Nebeneinander</button>
        <button data-aktion="link">Link zu dieser Ansicht kopieren</button></div></div>
      <div class="lab-haupt"><div id="labGraph"></div>
      <input type="range" id="labX" min="-10" max="10" step="0.1" value="1.5" aria-label="Stelle x₀">
      <div class="lab-info" id="labInfo"></div></div>
    </div></section>`;
}

// Zahl mit Komma und echtem Minus, höchstens zwei Nachkommastellen
const labZahl = v => String(+(Math.abs(v) < 5e-3 ? 0 : v).toFixed(2)).replace('.', ',').replace('-', '−');
// Vielfaches von π/2 als Text: q = 1 → π/2, q = 2 → π, q = −3 → −3π/2
const labPi = q => (q < 0 ? '−' : '') + (q % 2 ? (Math.abs(q) === 1 ? '' : Math.abs(q)) + 'π/2' : (Math.abs(q) === 2 ? '' : Math.abs(q / 2)) + 'π');
// Formeln im Text unter dem Graphen: LaTeX, sofort gesetzt mit MathLive (schnell genug für den Schieberegler)
const labTex = l => MathLive.convertLatexToMarkup(l);
const labZahlTex = v => labZahl(v).replace('−', '-').replace(',', '{,}');
// Vielfaches von π/2 als LaTeX: q = 1 → π/2, q = 2 → π, q = −3 → −3π/2
const labPiTex = q => (q < 0 ? '-' : '') + (q % 2 ? `\\frac{${Math.abs(q) === 1 ? '' : Math.abs(q)}\\pi}{2}` : `${Math.abs(q) === 2 ? '' : Math.abs(q / 2)}\\pi`);

function laborZeichnen() {
  const box = $('#labor'); if (!box) return;
  let f;
  try { f = termFunktion(labTerm(), { a: +$('#labA').value }); }
  catch (e) { $('#labInfo').innerHTML = `<span class="lab-fehler">${e}</span>`; return; }
  $('.lab-a').hidden = !f.hatA;
  const modi = box.dataset.modi.split(' '), an = m => modi.includes(m), w = +box.dataset.w;
  let x0 = +$('#labX').value;
  let W = $('#labGraph').clientWidth;
  const N = 600;
  const trig = /sin|cos|tan/i.test(labTerm());
  // Stellen bei trigonometrischen Funktionen im Bogenmaß, z. B. 3π/2
  const stelleTex = x => trig && Math.abs(x / (Math.PI / 2) - Math.round(x / (Math.PI / 2))) < 1e-4 && Math.round(x / (Math.PI / 2)) ? labPiTex(Math.round(x / (Math.PI / 2))) : labZahlTex(x);
  const intervall = (a, b) => labTex(`\\left[${stelleTex(a)};\\,${stelleTex(b)}\\right]`), z = labZahlTex;
  const xs = Array.from({ length: N + 1 }, (_, i) => -w + 2 * w * i / N);
  if (!xs.map(f).some(isFinite)) { $('#labGraph').innerHTML = ''; $('#labInfo').innerHTML = '<span class="lab-fehler">Die Funktion ist in diesem Ausschnitt nicht definiert.</span>'; return; }
  const X = x => (x + w) / (2 * w) * W;

  // Koordinatensystem für fn: x und y gleich skaliert; die Höhe ergibt sich aus dem y-Bereich (höchstens ±0,75·Ausschnitt), die x-Achse ist immer zu sehen
  const system = fn => {
    const ws = xs.map(fn).filter(isFinite);
    let lo = Math.max(Math.min(0, ...ws), -.75 * w), hi = Math.min(Math.max(0, ...ws), .75 * w);
    if (hi - lo < .6 * w) { const m = (hi + lo) / 2; lo = m - .3 * w; hi = m + .3 * w; }
    const pad = (hi - lo) * .06; lo -= pad; hi += pad;
    return { lo, hi, get H() { return Math.round(W * (hi - lo) / (2 * w)); }, Y: y => (hi - y) * W / (2 * w) };
  };

  // Vorzeichen von f' bzw. f'' auf dem Raster, Bereiche gleicher Art zusammenfassen
  const vz = (v, eps) => isNaN(v) ? NaN : v > eps ? 1 : v < -eps ? -1 : 0;
  const artM = x => vz(ableitung(f, x), 1e-6), artK = x => vz(abl2(f, x), 1e-4);
  const bereiche = art => {
    const kat = xs.map(art);
    // einzelne Nullstellen von f' bzw. f'' zwischen zwei Vorzeichen gehören zum Nachbarbereich (z. B. x³ bei 0); die genaue Grenze liefert grenze()
    for (let i = 1; i < N; i++) if (kat[i] === 0 && kat[i - 1] && kat[i + 1]) kat[i] = kat[i - 1];
    const ber = [];
    kat.forEach((k, i) => ber.length && Object.is(ber.at(-1).k, k) ? ber.at(-1).bis = i : ber.push({ k, von: i, bis: i }));
    const grenze = (a, b) => {
      const ka = art(a); let l = a, r = b;
      for (let n = 0; n < 40; n++) { const m = (l + r) / 2; Object.is(art(m), ka) ? l = m : r = m; }
      return (l + r) / 2;
    };
    ber.forEach((b, j) => { b.xa = j ? ber[j - 1].xb : -w; b.xb = j < ber.length - 1 ? grenze(xs[b.bis], xs[b.bis + 1]) : w; });
    return ber;
  };
  // Vorzeichenwechsel: bei f' Extremstellen, bei f'' Wendestellen
  const wechsel = ber => ber.slice(1).filter((b, j) => b.k * ber[j].k === -1).map(b => b.xa);

  const pfad = (fn, a, b, S) => {
    let d = '', neu = true;
    for (let i = 0; i <= 200; i++) {
      const x = a + (b - a) * i / 200, y = fn(x);
      if (!isFinite(y) || y < S.lo - (S.hi - S.lo) || y > S.hi + (S.hi - S.lo)) { neu = true; continue; }
      d += `${neu ? 'M' : 'L'}${X(x).toFixed(1)},${S.Y(y).toFixed(1)}`; neu = false;
    }
    return d;
  };
  // Farben: Monotonie grün/rot, Krümmung blau/orange
  const cls = k => k === 1 ? 'kp' : k === -1 ? 'kn' : 'kz', clsK = k => k === 1 ? 'kl' : k === -1 ? 'kr' : 'kz';
  const baender = (ber, S, c = cls) => ber.filter(b => !isNaN(b.k)).map(b => `<rect class="band ${c(b.k)}" x="${X(b.xa)}" y="0" width="${X(b.xb) - X(b.xa)}" height="${S.H}"/>`).join('');
  const senkrecht = (x, S) => `<line class="hilfs" x1="${X(x)}" y1="0" x2="${X(x)}" y2="${S.H}"/>`;
  const marke = (x, y, S, t) => `<circle class="wechsel" cx="${X(x)}" cy="${S.Y(y)}" r="5"/><text class="lbl" x="${X(x)}" y="${S.Y(y) - 10}" text-anchor="middle">${t}</text>`;

  // Raster: Kästchen 1 (kleiner Ausschnitt: 0,5), beschriftet je nach Ausschnitt; trigonometrisch auf der x-Achse Vielfache von π/2
  const randFrei = x => Math.abs(X(x) - W / 2) < W / 2 - 16;
  const svg = (S, name, unten, oben) => {
    const { lo, hi, H, Y } = S, g = w <= 3 ? .5 : 1, ls = w > 6 ? 2 : w > 3 ? 1 : .5, gx = trig ? Math.PI / (w <= 3 ? 4 : 2) : g;
    const yAchse = X(0), xAchse = Math.min(Math.max(Y(0), 12), H - 4), xLbl = xAchse + 15 > H ? xAchse - 6 : xAchse + 15;
    let s = unten;
    for (let k = Math.ceil(-w / gx); k * gx <= w; k++) s += `<line class="gr" x1="${X(k * gx)}" y1="0" x2="${X(k * gx)}" y2="${H}"/>`;
    for (let k = Math.ceil(lo / g); k * g <= hi; k++) {
      const y = +(k * g).toFixed(6);
      s += `<line class="gr" x1="0" y1="${Y(y)}" x2="${W}" y2="${Y(y)}"/>`;
      if (y && y % ls === 0) s += `<text x="${yAchse + 5}" y="${Y(y) + 4}">${labZahl(y)}</text>`;
    }
    if (trig) for (let q = -Math.floor(w / (Math.PI / 2)); q * Math.PI / 2 <= w; q++) { if (q && (w <= 6 || q % 2 === 0) && randFrei(q * Math.PI / 2)) s += `<text x="${X(q * Math.PI / 2)}" y="${xLbl}" text-anchor="middle">${labPi(q)}</text>`; }
    else for (let k = Math.ceil(-w / ls); k * ls <= w; k++) { const x = k * ls; if (x && randFrei(x)) s += `<text x="${X(x)}" y="${xLbl}" text-anchor="middle">${labZahl(x)}</text>`; }
    s += `<line class="ax" x1="0" y1="${Y(0)}" x2="${W}" y2="${Y(0)}"/><line class="ax" x1="${yAchse}" y1="0" x2="${yAchse}" y2="${H}"/>`;
    return `<svg class="lab-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Graph von ${name}">${s}${oben}<text class="name" x="8" y="20">${name}</text></svg>`;
  };

  const fs = x => ableitung(f, x), fS = system(f), aS = (an('ableiten') || an('ableitung')) && system(fs);
  // Zusätzliche Graphen von f′ (falls nicht schon da) und f″
  const zus = (box.dataset.zusatz || '').split(' '), f2 = x => abl2(f, x);
  const S1 = !aS && zus.includes('f1') && system(fs), S2 = zus.includes('f2') && system(f2);
  // Alle Graphen zusammen höchstens 75 % der Fensterhöhe, sonst schmaler (x und y bleiben gleich skaliert)
  // Nebeneinander: jeder Graph bekommt einen Teil der Breite (Knopf nur bei mehreren Graphen)
  const alle = [fS, aS, S1, S2].filter(Boolean), neben = box.dataset.neben === 'an' && alle.length > 1;
  $('[data-schalter="neben"]').hidden = alle.length < 2;
  if (neben) W = (W - 12 * (alle.length - 1)) / alle.length;
  W = Math.min(W, Math.max(neben ? 200 : 280, .75 * innerHeight * 2 * w / (neben ? Math.max(...alle.map(S => S.hi - S.lo)) : alle.reduce((s, S) => s + S.hi - S.lo, 0))));
  // Magnet: rastet bei Nullstellen, Extrem- und Wendestellen ein (nicht beim Raten und Grafisch ableiten)
  let rast = '';
  if (!LABOR_ALLEIN.includes(box.dataset.modi) && W) {
    const stellen = [
      ...wechsel(bereiche(x => vz(f(x), 0))).filter(x => Math.abs(f(x)) < 1e-6).map(x => [x, 'Nullstelle']),
      ...wechsel(bereiche(artM)).map(x => [x, 'Extremstelle']),
      ...wechsel(bereiche(artK)).map(x => [x, 'Wendestelle'])];
    const nah = stellen.sort((a, b) => Math.abs(a[0] - x0) - Math.abs(b[0] - x0))[0];
    if (nah && Math.abs(nah[0] - x0) <= Math.min(16 * w / W, .15)) {
      rast = [...new Set(stellen.filter(([x]) => Math.abs(x - nah[0]) < 1e-3).map(([, n]) => n))].join(' und ');
      x0 = nah[0];
    }
  }
  const y0 = f(x0), m = ableitung(f, x0), m2 = abl2(f, x0);
  // Gerade durch (x₀ | y₀) mit Steigung k über den ganzen Ausschnitt
  const gerade = (k, kl) => `<line class="${kl}" x1="${X(-w)}" y1="${fS.Y(y0 - k * (w + x0))}" x2="${X(w)}" y2="${fS.Y(y0 + k * (w - x0))}"/>`;
  const h = +$('#labH').value, xq = x0 + h, yq = f(xq), ms = (yq - y0) / h;
  // Gezeichnete Breite des Steigungsdreiecks: bei steilen Tangenten oder kleinem Ausschnitt kleiner (ähnliches Dreieck), beschriftet bleibt es mit 1 und m
  const sdx = () => [1, .5, .25, .1, .05, .02, .01].find(d => d <= w / 2 && Math.abs(m) * d <= .25 * (fS.hi - fS.lo)) ?? .01;
  // Punkt P, auf Wunsch mit Tangente und Steigungsdreieck, Sekante durch Q und Normale
  const punktP = (dreieck, sekante, normale) => {
    if (!isFinite(y0)) return '';
    const Y = fS.Y;
    let s = `<line class="hilfs" x1="${X(x0)}" y1="${Y(0)}" x2="${X(x0)}" y2="${Y(y0)}"/>`;
    if (sekante && h && isFinite(yq)) s += gerade(ms, 'sekante') + `<path class="dreieck sek" d="M${X(x0)},${Y(y0)}H${X(xq)}V${Y(yq)}"/>
      <text x="${X(x0 + h / 2)}" y="${Y(y0) + (ms * h > 0 ? 15 : -7)}" text-anchor="middle">h</text>
      <circle class="punkt sek" cx="${X(xq)}" cy="${Y(yq)}" r="5"/><text class="lbl sek" x="${X(xq) + 8}" y="${Y(yq) - 8}">Q</text>`;
    if (normale && isFinite(m)) s += Math.abs(m) < 1e-9 ? `<line class="normale" x1="${X(x0)}" y1="0" x2="${X(x0)}" y2="${fS.H}"/>` : gerade(-1 / m, 'normale');
    if (dreieck && isFinite(m)) {
      s += gerade(m, 'tangente');
      const dx = sdx();
      s += `<path class="dreieck" d="M${X(x0)},${Y(y0)}H${X(x0 + dx)}V${Y(y0 + m * dx)}"/>
        <text x="${X(x0 + dx / 2)}" y="${Y(y0) + (m > 0 ? 15 : -7)}" text-anchor="middle">1</text>
        <text class="lbl" x="${X(x0 + dx) + 6}" y="${Y(y0 + m * dx / 2) + 4}">${labZahl(m)}</text>`;
    }
    return s + `<circle class="punkt" cx="${X(x0)}" cy="${Y(y0)}" r="5.5"/>` + (sekante ? `<text class="lbl" x="${X(x0) - 8}" y="${Y(y0) - 8}" text-anchor="end">P</text>` : '');
  };
  // Geradengleichung y = kx + b als LaTeX
  const geradeTex = (n, k, b) => {
    k = +k.toFixed(2); b = +b.toFixed(2);
    const kx = k === 0 ? '' : k === 1 ? 'x' : k === -1 ? '-x' : `${z(k)}x`;
    return `${n}\\colon y = ${kx}${kx && b ? (b > 0 ? ' + ' : ' - ') + z(Math.abs(b)) : kx ? '' : z(b)}`;
  };
  // Nullstellen: Vorzeichenwechsel von f und Berührstellen (|f| hat dort ein Minimum nahe 0)
  const nullstellen = () => {
    const ns = wechsel(bereiche(x => vz(f(x), 0))).filter(x => Math.abs(f(x)) < 1e-6); // nicht bei Polstellen wie 1/x
    for (let i = 1; i < N; i++) {
      const [a, b, c] = [xs[i - 1], xs[i], xs[i + 1]].map(x => Math.abs(f(x)));
      if (!(b <= a && b <= c)) continue;
      let l = xs[i - 1], r = xs[i + 1];
      for (let n = 0; n < 60; n++) { const m1 = l + (r - l) / 3, m2 = r - (r - l) / 3; Math.abs(f(m1)) < Math.abs(f(m2)) ? r = m2 : l = m1; }
      const x = (l + r) / 2;
      if (Math.abs(f(x)) < 1e-7 && !ns.some(n => Math.abs(n - x) < 1e-3)) ns.push(x);
    }
    return ns.sort((a, b) => a - b);
  };
  // Stelle des Schiebereglers direkt eingesetzt: f(−1,9), f′(−1,9)
  const st = `(${z(x0)})`;
  let bild, info;

  if (an('ableitung')) {
    // Spurpunkte (x₀ | f′(x₀)) sammeln, bis sich Funktion, a oder Ausschnitt ändern
    const key = [labTerm(), $('#labA').value, w].join('|');
    if (key !== labSpurKey) { labSpur.clear(); labTipp = null; labSpurKey = key; }
    // Erst raten: Steigung erst nach einem Tipp in den Graphen von f′ aufdecken
    if (labTipp && labTipp.x !== x0) labTipp = null;
    const offen = box.dataset.raten !== 'an' || labTipp, voll = box.dataset.voll === 'an';
    // Spurpunkt nur auf Knopfdruck („Punkt setzen“), sobald die Steigung zu sehen ist
    labJetzt = isFinite(m) && offen ? { x: x0, m } : null;
    labAS = { hi: aS.hi, k: 2 * w / W };
    bild = svg(fS, 'f', '', `<path class="kurve k0" d="${pfad(f, -w, w, fS)}"/>${senkrecht(x0, fS)}`
        + (offen ? punktP(true, false, false) : (isFinite(m) && isFinite(y0) ? gerade(m, 'tangente') : '') + punktP(false, false, false)))
      + svg(aS, 'f′', '', (voll ? `<path class="kurve abl voll" d="${pfad(fs, -w, w, aS)}"/>` : '') + senkrecht(x0, aS)
        + [...labSpur].map(([x, y]) => `<circle class="spur" cx="${X(x)}" cy="${aS.Y(y)}" r="3.5"/>`).join('')
        + (labTipp ? `<circle class="tipp" cx="${X(x0)}" cy="${aS.Y(labTipp.y)}" r="6"/>` : '')
        // Höhe des Steigungsdreiecks wird zum y-Wert des Spurpunkts
        + (isFinite(m) && offen ? `<line class="dreieck" x1="${X(x0)}" y1="${aS.Y(0)}" x2="${X(x0)}" y2="${aS.Y(m)}"/><circle class="punkt" cx="${X(x0)}" cy="${aS.Y(m)}" r="5.5"/>` : ''));
    const d = labTipp && Math.abs(labTipp.y - m), tol = .2 + .1 * Math.abs(m);
    info = !isFinite(m) ? `${labTex(`f'${st}`)} lässt sich nicht bestimmen.`
      : !offen ? `Schätze die Steigung der Tangente bei ${labTex(`x = ${z(x0)}`)} und tippe in den Graphen von ${labTex("f'")}, wo der Punkt liegen müsste.`
      : (labTipp ? `<div>Dein Tipp: ${labTex(z(labTipp.y))} · richtig: ${labTex(`f'${st} = ${z(m)}`)} · <b>${d <= tol ? 'sehr gut!' : d <= 3 * tol ? 'knapp daneben' : 'daneben – vergleiche mit dem Steigungsdreieck'}</b></div>` : '')
        + `<div>Steigungsdreieck: 1 nach rechts, ${Math.abs(m) < 5e-3 ? 'Höhe ' + labTex('0') : labTex(z(Math.abs(m))) + ' nach ' + (m < 0 ? 'unten' : 'oben')}, also ${labTex(`f'${st} = ${z(m)}`)}. Mit „Punkt setzen“ wird daraus der Spurpunkt ${labTex(`(${z(x0)}\\mid ${z(m)})`)} von ${labTex("f'")}.</div>`;
    // Wertetabelle der Spurpunkte
    const pkte = [...labSpur].sort((p, q) => p[0] - q[0]), zelle = x => `<td${x === x0 ? ' class="jetzt"' : ''}>`;
    if (pkte.length) info += `<div class="lab-tabelle"><table><tr><th><i>x</i></th>${pkte.map(([x]) => zelle(x) + labZahl(x)).join('</td>')}</td></tr>
      <tr><th><i>f</i>(<i>x</i>)</th>${pkte.map(([x]) => zelle(x) + labZahl(f(x))).join('</td>')}</td></tr>
      <tr><th><i>f′</i>(<i>x</i>)</th>${pkte.map(([x, y]) => zelle(x) + labZahl(y)).join('</td>')}</td></tr></table></div>`;
  } else if (an('ableiten')) {
    if (box.dataset.weg === 'regler') {
      // f′ entsteht beim Schieben: jede Tangentensteigung wird zu einem Punkt (x₀ | f′(x₀))
      bild = svg(fS, 'f', '', `<path class="kurve k0" d="${pfad(f, -w, w, fS)}"/>${senkrecht(x0, fS)}${punktP(true, false, false)}`)
        + svg(aS, 'f′', '', `${senkrecht(x0, aS)}<path class="kurve abl" d="${pfad(fs, -w, x0, aS)}"/>`
          + (isFinite(m) ? `<circle class="punkt" cx="${X(x0)}" cy="${aS.Y(m)}" r="5.5"/>` : ''));
      info = !isFinite(m) ? `${labTex(`f'${st}`)} lässt sich nicht bestimmen.`
        : `Steigung der Tangente ${labTex(`f'${st} = ${z(m)}`)} wird zum Punkt ${labTex(`(${z(x0)}\\mid ${z(m)})`)} auf dem Graphen von ${labTex("f'")}`;
    } else {
      const schritt = +box.dataset.schritt, berM = bereiche(artM), E = wechsel(berM), Wd = wechsel(bereiche(artK));
      let o = `<path class="kurve k0" d="${pfad(f, -w, w, fS)}"/>`, u = '';
      for (const x of [...E, ...Wd]) { o += senkrecht(x, fS); u += senkrecht(x, aS); }
      for (const x of E) o += marke(x, f(x), fS, 'E');
      for (const x of Wd) o += marke(x, f(x), fS, 'W');
      if (schritt >= 2) {
        for (const b of berM) if (!isNaN(b.k) && b.k && X(b.xb) - X(b.xa) > 14)
          u += `<text class="vz ${cls(b.k)}" x="${X((b.xa + b.xb) / 2)}" y="${aS.Y(0) + (b.k > 0 ? -8 : 18)}" text-anchor="middle">${b.k > 0 ? '+' : '−'}</text>`;
        for (const x of E) u += marke(x, 0, aS, 'N');
        for (const x of Wd) u += marke(x, fs(x), aS, 'E');
      }
      if (schritt >= 3) u = `<path class="kurve abl" d="${pfad(fs, -w, w, aS)}"/>` + u;
      bild = svg(fS, 'f', schritt >= 2 ? baender(berM, fS) : '', o) + svg(aS, 'f′', schritt >= 2 ? baender(berM, aS) : '', u);
      const liste = xs => xs.length ? labTex('x = ' + xs.map(stelleTex).join(';\\ ')) : 'keine';
      // Sattelstellen: Wendestellen mit f′ = 0 (kein Vorzeichenwechsel von f′, also keine Extremstelle)
      const Sa = Wd.filter(x => Math.abs(fs(x)) < 1e-3);
      info = [
        `Markiere bei ${labTex('f')} die Extremstellen (E): ${liste(E)} und die Wendestellen (W): ${liste(Wd)}.`
          + (Sa.length ? ` Bei ${liste(Sa)} ist zusätzlich ${labTex("f'(x) = 0")}, aber ${labTex("f'")} wechselt dort nicht das Vorzeichen: ein <b>Sattelpunkt</b> (Wendepunkt mit waagrechter Tangente), kein Extrempunkt.` : ''),
        `Übertragen: Aus jeder Extremstelle von ${labTex('f')} wird eine <b>Nullstelle</b> von ${labTex("f'")}, aus jeder Wendestelle eine <b>Extremstelle</b> von ${labTex("f'")}. Wo ${labTex('f')} steigt, liegt ${labTex("f'")} über der x-Achse (+), wo ${labTex('f')} fällt, darunter (−).`
          + (Sa.length ? ` Aus dem Sattelpunkt wird ein Extrempunkt von ${labTex("f'")} auf der x-Achse: ${labTex("f'")} berührt sie dort.` : ''),
        `${labTex("f'")} zeichnen: durch die Nullstellen und Extrempunkte, oberhalb der x-Achse bei +, unterhalb bei −.`,
      ][schritt - 1];
    }
  } else {
    // Steigung, Monotonie und Krümmung lassen sich kombinieren: Monotonie färbt den Graphen, Krümmung den Hintergrund
    const berM = an('monotonie') && bereiche(artM), berK = an('kruemmung') && bereiche(artK);
    const kurve = berM ? berM.filter(b => !isNaN(b.k)).map(b => `<path class="kurve ${cls(b.k)}" d="${pfad(f, b.xa, b.xb, fS)}"/>`).join('')
      : `<path class="kurve k0" d="${pfad(f, -w, w, fS)}"/>`;
    const marken = (ber, t) => ber ? wechsel(ber).filter(x => isFinite(f(x))).map(x => marke(x, f(x), fS, t)).join('') : '';
    const N0 = an('nullstellen') ? nullstellen() : [];
    bild = svg(fS, 'f', berK ? baender(berK, fS, clsK) : berM ? baender(berM, fS) : '',
      kurve + N0.map(x => marke(x, 0, fS, 'N')).join('') + marken(berM, 'E') + marken(berK, 'W') + punktP(an('steigung'), an('sekante'), an('normale')));

    // Text unter dem Graphen (ohne MathJax, damit der Schieberegler flüssig bleibt)
    const zeile = (ber, n, v, eps, art, c) => {
      if (!isFinite(v)) return `<div>Am Rand des Definitionsbereichs lässt sich ${labTex(n + st)} nicht bestimmen.</div>`;
      const k = vz(v, eps), hier = ber.find(b => x0 >= b.xa && x0 <= b.xb);
      return `<div>${labTex(`${n}${st} = ${z(v)}${k > 0 ? ' > 0' : k < 0 ? ' < 0' : ''}`)}` + (k === 0
        ? (n === "f'" ? ' · waagrechte Tangente' : ' · mögliche Wendestelle')
        : ` · auf ${intervall(hier.xa, hier.xb)}: <b class="${c(hier.k)}">${LABOR_ART[art][hier.k]}</b>`) + '</div>'
        + `<ul class="lab-liste">${ber.filter(b => !isNaN(b.k) && b.xb - b.xa > 1e-3)
          .map(b => `<li><i class="${c(b.k)}"></i>${intervall(b.xa, b.xb)}: ${LABOR_ART[art][b.k]}</li>`).join('')}</ul>`;
    };
    const tm = isFinite(m), xh = `(${z(xq)})`;
    info = !isFinite(y0) ? `${labTex(`f${st}`)} ist nicht definiert.`
      : `<div>${labTex(`f${st} = ${z(y0)}`)}${rast ? ` · <b>${rast}</b>` : ''}</div>`
        + (an('steigung') && tm ? `<div>Tangente ${labTex(`y = ${z(m)}\\cdot ${Math.abs(x0) < 5e-3 ? 'x' : `\\left(x ${x0 < 0 ? '+' : '-'} ${z(Math.abs(x0))}\\right)`}${Math.abs(y0) < 5e-3 ? '' : ` ${y0 < 0 ? '-' : '+'} ${z(Math.abs(y0))}`}`)}</div>`
          + `<div>${labTex(geradeTex('t', m, y0 - m * x0))}</div>` : '')
        + (an('sekante') ? `<div>${!h ? `Für ${labTex('h = 0')} gibt es keine Sekante.` : !isFinite(yq) ? `${labTex(`f${xh}`)} ist nicht definiert.`
          : `Sekante durch ${labTex('P')} und ${labTex(`Q(${z(xq)}\\mid ${z(yq)})`)}: ${labTex(`m_s = \\frac{f${xh} - f${st}}{${z(h)}} = ${z(ms)}`)}`
            + (tm ? ` · ${labTex(`m_s - f'${st} = ${z(ms - m)}`)}` : '')}</div>` : '')
        + (an('normale') && tm ? `<div>${Math.abs(m) < 1e-9 ? `Normale ${labTex(`n\\colon x = ${z(x0)}`)}`
          : `Steigung der Normale ${labTex(`m_n = -\\frac{1}{${z(m)}} = ${z(-1 / m)}`)} · ${labTex(geradeTex('n', -1 / m, y0 + x0 / m))}`}</div>` : '')
        + (an('nullstellen') ? `<div>Nullstellen: ${N0.length ? labTex('x = ' + N0.map(stelleTex).join(';\\ ')) : 'keine in diesem Ausschnitt'}</div>` : '')
        + (berM ? zeile(berM, "f'", m, 1e-6, 'monotonie', cls) : '') + (berK ? zeile(berK, "f''", m2, 1e-4, 'kruemmung', clsK) : '');
  }
  // Zusätzliche Graphen darunter, mit der Stelle des Schiebereglers (wenn er zu sehen ist)
  const regler = !!$('#labX').offsetParent;
  const zusatzGraph = (S, fn, name, kl) => svg(S, name, '', `<path class="kurve ${kl}" d="${pfad(fn, -w, w, S)}"/>`
    + (regler ? senkrecht(x0, S) + (isFinite(fn(x0)) ? `<circle class="punkt" cx="${X(x0)}" cy="${S.Y(fn(x0))}" r="4.5"/>` : '') : ''));
  if (S1) bild += zusatzGraph(S1, fs, 'f′', 'abl');
  if (S2) bild += zusatzGraph(S2, f2, 'f″', 'abl2');
  $('#labGraph').innerHTML = bild;
  // Schieberegler genau unter dem Graphen, damit seine Stelle zur x-Achse passt
  $('#labX').style.width = (neben ? alle.length * W + 12 * (alle.length - 1) : W) + 'px';
  $('#labInfo').innerHTML = info;
  // Wertetabelle: aktuelle Spalte sichtbar halten
  const t = $('.lab-tabelle'), j = t && t.querySelector('.jetzt');
  if (j) t.scrollLeft = j.offsetLeft - t.clientWidth / 2;
  const sb = $('[data-aktion="setzen"]'); if (sb) sb.disabled = !labJetzt;
}

// Nach dem Aufbau der Seite: Schieberegler an Ausschnitt und Ansicht anpassen, dann zeichnen
function laborStart() { if (!$('#labor')) return; laborBreite(); laborAusschnitt(); laborZeichnen(); }

// Werkbank: auf breiten Bildschirmen Bedienspalte links (Ansichten immer offen), Graph rechts
const labBreit = matchMedia('(min-width: 960px)');
function laborBreite() {
  const box = $('#labor'); if (!box) return;
  box.classList.toggle('breit', labBreit.matches);
  box.querySelector('.lab-menu').open = labBreit.matches;
}
labBreit.addEventListener('change', () => { laborBreite(); laborZeichnen(); });

// Spurpunkte der Ansicht Ableitung: Stelle → f′(Stelle)
const labSpur = new Map();
let labSpurKey = '', labTipp = null, labJetzt = null, labAS = null, labTimer = null;

// Abspielen: der Punkt läuft von selbst nach rechts
function labAbspielen(an) {
  clearInterval(labTimer); labTimer = null;
  const b = $('[data-aktion="abspielen"]'), r = $('#labX');
  if (b) { b.textContent = an ? '⏸ Anhalten' : '▶ Abspielen'; b.classList.toggle('on', an); }
  if (!an) return;
  if (+r.value >= +r.max) r.value = r.min;
  labTimer = setInterval(() => { if (!r.isConnected || +r.value >= +r.max) return labAbspielen(false); r.stepUp(); laborZeichnen(); }, 50);
}
// Link mit Funktion, Ansichten und Ausschnitt in die Zwischenablage
function labLink(b) {
  const box = $('#labor'), q = new URLSearchParams({ f: labTerm() });
  if (box.dataset.modi) q.set('ansicht', box.dataset.modi.split(' ').join(','));
  if (box.dataset.zusatz) q.set('zusatz', box.dataset.zusatz.split(' ').join(','));
  if (box.dataset.w !== '10') q.set('w', box.dataset.w);
  if (!$('.lab-a').hidden) q.set('a', $('#labA').value);
  if (box.dataset.neben === 'an') q.set('neben', '1');
  if (document.body.dataset.kurs) q.set('kurs', document.body.dataset.kurs);
  const url = location.origin + location.pathname + '?' + q + location.hash;
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
    .then(() => { b.textContent = '✓ Link kopiert'; setTimeout(() => b.textContent = 'Link zu dieser Ansicht kopieren', 2500); },
      () => prompt('Link zum Kopieren:', url));
}

// Ausschnitt −w bis w; der Punkt bleibt im Ausschnitt
function laborAusschnitt() {
  const box = $('#labor'), w = +$('#labW').value, r = $('#labX');
  box.dataset.w = r.max = w; r.min = -w; r.value = Math.max(-w, Math.min(w, r.value));
  $('#labWText').textContent = `−${labZahl(w)} bis ${labZahl(w)}`;
  // Ableitung und Grafisch ableiten beginnen am linken Rand
  if (LABOR_ALLEIN.includes(box.dataset.modi)) r.value = -w;
}
document.addEventListener('input', e => {
  if (e.target.id === 'labW') laborAusschnitt();
  if (e.target.id === 'labA') $('#labAText').textContent = `a = ${labZahl(+e.target.value)}`;
  if (e.target.id === 'labH') $('#labHText').textContent = `h = ${labZahl(+e.target.value)}`;
  if (e.target.id === 'labX') labAbspielen(false);
  if (['labF', 'labX', 'labW', 'labA', 'labH'].includes(e.target.id)) laborZeichnen();
});
// Nach der Eingabe xxx als x³ anzeigen (x² entsprechend)
document.addEventListener('change', e => {
  if (e.target.id !== 'labF') return;
  const t = e.target.value, n = t.replace(/(?<![\\A-Za-z])x{2,}(?![A-Za-z^])/g, s => `x^{${s.length}}`);
  if (n !== t) { e.target.value = n; laborZeichnen(); }
});
// Punkt direkt im Graphen ziehen (nur waagrecht, senkrecht scrollt die Seite weiter)
// Vollbild, z. B. für den Beamer (in einem iframe nur mit allow="fullscreen", sonst füllt es das iframe)
function labVollbild() {
  const box = $('#labor'), an = !box.classList.contains('vollbild');
  box.classList.toggle('vollbild', an);
  if (an && box.requestFullscreen) box.requestFullscreen().catch(() => {});
  if (!an && document.fullscreenElement) document.exitFullscreen();
  $('[data-aktion="vollbild"]').textContent = an ? '✕ Vollbild beenden' : '⛶ Vollbild';
  laborZeichnen();
}
document.addEventListener('fullscreenchange', () => { const box = $('#labor'); if (box && !document.fullscreenElement && box.classList.contains('vollbild')) labVollbild(); });
document.addEventListener('keydown', e => { const box = $('#labor'); if (e.key === 'Escape' && box && box.classList.contains('vollbild') && !document.fullscreenElement) labVollbild(); });

// Gezogen wird im Graphen, in dem der Finger aufgesetzt hat (wichtig bei „Nebeneinander“)
let labZiehen = false, labZiehNr = 0;
function labZiehe(e) {
  const r = $('#labGraph').querySelectorAll('svg')[labZiehNr].getBoundingClientRect(), w = +$('#labor').dataset.w;
  $('#labX').value = ((e.clientX - r.left) / r.width * 2 - 1) * w; // rastet auf die Schrittweite des Reglers ein
  laborZeichnen();
}
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('#labGraph');
  if (!g || !$('#labX').offsetParent) return;
  labAbspielen(false);
  // Erst raten: Tipp in den Graphen von f′ setzen (y-Wert auf eine Nachkommastelle)
  const box = $('#labor'), s = e.target.closest('svg[aria-label="Graph von f′"]');
  if (box.dataset.modi === 'ableitung' && box.dataset.raten === 'an' && s) {
    if (labTipp) return;
    const r = s.getBoundingClientRect();
    labTipp = { x: +$('#labX').value, y: Math.round((labAS.hi - (e.clientY - r.top) * s.viewBox.baseVal.width / r.width * labAS.k) * 10) / 10 };
    return laborZeichnen();
  }
  labZiehNr = Math.max(0, [...g.querySelectorAll('svg')].indexOf(e.target.closest('svg')));
  labZiehen = true; g.setPointerCapture(e.pointerId); labZiehe(e);
});
document.addEventListener('pointermove', e => { if (labZiehen) labZiehe(e); });
document.addEventListener('pointerup', () => labZiehen = false);
document.addEventListener('pointercancel', () => labZiehen = false);
document.addEventListener('click', e => {
  const b = e.target.closest('#labor button'), box = $('#labor'); if (!b) return;
  if (b.dataset.f) { $('#labF').value = termFunktion(b.dataset.f).tex; b.closest('details').open = false; }
  // Ansichten an- und abwählen; Ableitung und Grafisch ableiten stehen für sich allein
  if (b.dataset.modus) {
    const m = b.dataset.modus, modi = box.dataset.modi.split(' ').filter(x => x && !LABOR_ALLEIN.includes(x));
    box.dataset.modi = LABOR_ALLEIN.includes(m) ? (box.dataset.modi === m ? '' : m)
      : (modi.includes(m) ? modi.filter(x => x !== m) : [...modi, m]).join(' ');
    box.querySelectorAll('[data-modus]').forEach(x => { const on = box.dataset.modi.split(' ').includes(x.dataset.modus); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    labAbspielen(false);
    // Ableitung: Spur beginnt neu am linken Rand, Schalter aus
    if (box.dataset.modi === 'ableitung') {
      labSpur.clear(); labTipp = null;
      box.querySelectorAll('.lab-ableitung [data-schalter]').forEach(x => { box.dataset[x.dataset.schalter] = ''; x.classList.remove('on'); x.setAttribute('aria-pressed', false); });
    }
    laborAusschnitt();
  }
  if (b.dataset.zusatz) {
    const z = box.dataset.zusatz.split(' ').filter(Boolean), on = !z.includes(b.dataset.zusatz);
    box.dataset.zusatz = (on ? [...z, b.dataset.zusatz] : z.filter(x => x !== b.dataset.zusatz)).join(' ');
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  }
  if (b.dataset.modus || b.dataset.zusatz) $('#labModiText').textContent = labModiName(box.dataset.modi, box.dataset.zusatz);
  if (b.dataset.schalter) {
    const n = b.dataset.schalter, on = box.dataset[n] !== 'an';
    box.dataset[n] = on ? 'an' : ''; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    if (n === 'raten') { labTipp = null; labAbspielen(false); }
  }
  if (b.dataset.aktion === 'abspielen') labAbspielen(!labTimer);
  if (b.dataset.aktion === 'setzen' && labJetzt) labSpur.set(labJetzt.x, labJetzt.m);
  if (b.dataset.aktion === 'loeschen') { labSpur.clear(); labTipp = null; }
  if (b.dataset.aktion === 'link') return labLink(b);
  if (b.dataset.aktion === 'vollbild') return labVollbild();
  for (const a of ['weg', 'schritt']) if (b.dataset[a]) { box.dataset[a] = b.dataset[a]; box.querySelectorAll(`[data-${a}]`).forEach(x => x.classList.toggle('on', x === b)); }
  if (b.dataset.weg === 'regler') $('#labX').value = -box.dataset.w;
  laborZeichnen();
});
// Ansichten-Menü schließen, wenn daneben getippt wird
document.addEventListener('click', e => document.querySelectorAll('.lab-leiste details[open], .labor:not(.breit) .lab-menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
addEventListener('resize', laborZeichnen);
