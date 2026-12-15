/* Komma & Co. – Lernspiel für Rechtschreibung, Zeichensetzung und Grammatik */
(function () {
  'use strict';
  const S = window.Speicher;
  const app = document.getElementById('app');
  const sheetRoot = document.getElementById('sheet-root');
  let DATEN = null;
  let runde = null;
  let timerId = null;

  const MODI = {
    dasdass: { name: 'das oder dass?', emoji: '🤔', kurz: 'Lückensatz, zwei Buttons', anleitung: 'Tippe auf das richtige Wort für die Lücke.' },
    komma: { name: 'Komma-Jagd', emoji: '🎯', kurz: 'Kommas an die richtige Stelle', anleitung: 'Tippe zwischen die Wörter, wo ein Komma hingehört. Vorsicht: Manchmal gehört nirgends eins hin!' },
    gross: { name: 'Groß oder klein?', emoji: '🔠', kurz: 'Tippe die großen Wörter an', anleitung: 'Alles ist kleingeschrieben. Tippe die Wörter an, die großgeschrieben werden müssen.' },
    retten: { name: 'Satz retten', emoji: '🛟', kurz: 'Allein stehende Nebensätze', anleitung: 'Hier steht ein Nebensatz allein. Welche Korrektur ist richtig?' },
    wahl: { name: 'Das richtige Wort', emoji: '🧩', kurz: 'Artikel, Endungen, Wortwahl', anleitung: 'Welche Lösung passt?' },
    detektiv: { name: 'Fehlerdetektiv', emoji: '🔍', kurz: 'Prüfungsmodus mit Text' }
  };
  const LOB = ['Richtig!', 'Super gemacht!', 'Genau so!', 'Stark!', 'Perfekt!', 'Klasse!'];
  const TROST = ['Nicht ganz – kein Problem!', 'Fast! Schau dir die Regel an.', 'Daraus lernst du am meisten.', 'Gut, dass du es jetzt übst!'];

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zufall = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function mischen(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const istGross = (w) => { const m = w.match(/\p{L}/u); return !!m && m[0] !== m[0].toLocaleLowerCase('de-DE'); };
  function ersterGross(w) {
    const i = w.search(/\p{L}/u);
    return i < 0 ? w : w.slice(0, i) + w[i].toLocaleUpperCase('de-DE') + w.slice(i + 1);
  }
  function ersterKlein(w) {
    const i = w.search(/\p{L}/u);
    return i < 0 ? w : w.slice(0, i) + w[i].toLocaleLowerCase('de-DE') + w.slice(i + 1);
  }
  const prozent = (r, n) => (n ? Math.round((r / n) * 100) : 0);
  function zeigen(html) { stoppeTimer(); sheetZu(); app.innerHTML = html; window.scrollTo(0, 0); }
  const $ = (sel, root) => (root || app).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || app).querySelectorAll(sel));

  /** Satz mit [Lösung] in Teile zerlegen: Text und Lücken */
  function lueckenTeile(satz) {
    const teile = []; const re = /\[([^\]]+)\]/g; let m; let pos = 0;
    while ((m = re.exec(satz))) {
      if (m.index > pos) teile.push({ text: satz.slice(pos, m.index) });
      teile.push({ luecke: m[1] });
      pos = re.lastIndex;
    }
    if (pos < satz.length) teile.push({ text: satz.slice(pos) });
    return teile;
  }
  const loesungsSatz = (satz) => esc(satz).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');

  function themeAnwenden() {
    const t = S.einstellung('theme');
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  /* ---------- Feedback-Fenster ---------- */
  function sheetZeigen(html, klasse, schliessbar) {
    sheetRoot.innerHTML = '<div class="sheet-hg"></div><div class="sheet ' + (klasse || '') + '" role="dialog">' + html + '</div>';
    if (schliessbar) $('.sheet-hg', sheetRoot).addEventListener('click', sheetZu);
    return $('.sheet', sheetRoot);
  }
  function sheetZu() { sheetRoot.innerHTML = ''; }

  function merksatzHtml(aufgabe) {
    const kat = DATEN.kategorien[aufgabe.kat];
    let saetze = kat.merksaetze || [];
    if (aufgabe.merksatz !== undefined) {
      const idx = [].concat(aufgabe.merksatz);
      saetze = idx.map((i) => saetze[i]).filter(Boolean);
    }
    if (!saetze.length) return '';
    return '<div class="merksatz"><b>Merksatz</b>' + saetze.map((m) => '<p>' + esc(m) + '</p>').join('') + '</div>';
  }

  /* ---------- Start ---------- */
  function zeigeStart() {
    runde = null;
    const d = S.daten;
    const tag = S.heute();
    const heuteT = d.tage[tag] || { n: 0, r: 0, runde: false };
    const serie = S.serie();
    const std = new Date().getHours();
    const gruss = std < 11 ? 'Guten Morgen!' : std < 18 ? 'Hallo!' : 'Guten Abend!';
    let pruefung = '';
    const pd = S.einstellung('pruefung');
    if (pd) {
      const tage = Math.round((new Date(pd) - new Date(tag)) / 86400000);
      if (tage >= 0) pruefung = '<span class="chip">📅 ' + (tage === 0 ? 'heute ist Prüfung' : tage === 1 ? 'noch 1 Tag' : 'noch ' + tage + ' Tage') + '</span>';
    }
    const groesse = S.einstellung('rundengroesse');
    const fertig = heuteT.runde;

    zeigen(`
      <div class="kopf">
        <div><div class="leise">${gruss}</div><h1>Komma &amp; Co.</h1></div>
        <div class="kopf-icons">
          <button class="icon-btn" data-ziel="statistik" aria-label="Statistik">📊</button>
          <button class="icon-btn" data-ziel="einstellungen" aria-label="Einstellungen">⚙️</button>
        </div>
      </div>
      <div class="chips">
        <span class="chip">🔥 Serie: ${serie} ${serie === 1 ? 'Tag' : 'Tage'}</span>
        <span class="chip">⭐ ${d.punkte} Punkte</span>
        ${pruefung}
      </div>
      <section class="karte tagesrunde">
        <h2>${fertig ? 'Tagesrunde geschafft! 🎉' : 'Deine Tagesrunde'}</h2>
        <p class="leise">${fertig ? 'Super! Du kannst gern noch eine Runde üben.' : groesse + ' Aufgaben, gemischt nach deinen Schwächen – etwa 10 Minuten.'}</p>
        <div class="balken" style="margin-bottom:14px;background:rgba(255,255,255,.25)"><i style="width:${Math.min(100, (heuteT.n / groesse) * 100)}%;background:#ffc83d"></i></div>
        <button class="btn btn-gross" id="start-runde">${fertig ? 'Noch eine Runde' : 'Los geht’s'}</button>
      </section>
      <h2>Gezielt üben</h2>
      <div class="modi">
        ${Object.keys(MODI).map((m) => `
          <button class="modus" data-modus="${m}">
            <span class="emoji" aria-hidden="true">${MODI[m].emoji}</span>
            <b>${MODI[m].name}</b><span class="leise">${MODI[m].kurz}</span>
          </button>`).join('')}
      </div>
      <h2>Für dich</h2>
      <button class="btn" data-ziel="fehlerliste" style="margin-bottom:10px">📝 Meine Fehlerliste</button>
      <button class="btn" data-ziel="statistik">📊 Statistik und Verlauf</button>
      <p class="leise mitte" style="margin-top:22px">Dein Fortschritt bleibt nur auf diesem Gerät.</p>
    `);
    $('#start-runde').addEventListener('click', () => rundeStarten('tages', {}));
    $$('[data-modus]').forEach((b) => b.addEventListener('click', () => {
      const m = b.dataset.modus;
      if (m === 'detektiv') zeigeDetektivListe(); else rundeStarten('modus', { modus: m });
    }));
    $$('[data-ziel]').forEach((b) => b.addEventListener('click', () => ({ statistik: zeigeStatistik, einstellungen: zeigeEinstellungen, fehlerliste: zeigeFehlerliste })[b.dataset.ziel]()));
  }

  /* ---------- Runde ---------- */
  function rundeStarten(typ, filter) {
    let pool = DATEN.aufgaben;
    if (filter.modus) pool = pool.filter((a) => a.modus === filter.modus);
    if (filter.kat) pool = pool.filter((a) => a.kat === filter.kat);
    const anzahl = Math.min(typ === 'tages' ? S.einstellung('rundengroesse') : 10, pool.length);
    if (!anzahl) return;
    runde = { typ, filter, aufgaben: S.rundeWaehlen(pool, DATEN.kategorien, anzahl), idx: 0, punkte: 0, richtig: 0, folge: 0, besteFolge: 0, kats: {} };
    zeigeAufgabe();
  }

  function zeigeAufgabe() {
    const a = runde.aufgaben[runde.idx];
    const kat = DATEN.kategorien[a.kat];
    const modus = MODI[a.modus];
    zeigen(`
      <div class="uebung-kopf">
        <button class="icon-btn" id="abbrechen" aria-label="Runde beenden">✕</button>
        <div class="balken"><i style="width:${(runde.idx / runde.aufgaben.length) * 100}%"></i></div>
        <div class="punkte" id="punkte">⭐ ${runde.punkte}</div>
      </div>
      <div class="karte">
        <div class="aufgabe-titel">${esc(modus.name)}${kat.name.toLowerCase() !== modus.name.replace('?', '').toLowerCase() ? ' · ' + esc(kat.name) : ''}</div>
        <div class="anleitung">${esc(a.frage || modus.anleitung)}</div>
        <div id="aufgabe"></div>
      </div>
      <p class="leise mitte">Aufgabe ${runde.idx + 1} von ${runde.aufgaben.length}</p>
    `);
    $('#abbrechen').addEventListener('click', () => {
      if (runde.idx === 0 || confirm('Runde beenden? Deine bisherigen Antworten sind gespeichert.')) zeigeStart();
    });
    const ziel = $('#aufgabe');
    ({ dasdass: modusDasDass, komma: modusKomma, gross: modusGross, retten: modusRetten, wahl: modusWahl })[a.modus](a, ziel);
  }

  /** Wird von jedem Modus nach der Antwort aufgerufen */
  function ausgewertet(a, richtig, loesungHtml) {
    S.antwort(a, richtig);
    let plus = 0;
    if (richtig) {
      runde.richtig++; runde.folge++;
      runde.besteFolge = Math.max(runde.besteFolge, runde.folge);
      plus = 10 + (runde.folge >= 3 ? 5 : 0);
      runde.punkte += plus; S.punkteDazu(plus);
    } else runde.folge = 0;
    const k = runde.kats[a.kat] || (runde.kats[a.kat] = { n: 0, r: 0 });
    k.n++; if (richtig) k.r++;
    $('#punkte').textContent = '⭐ ' + runde.punkte;

    const titel = richtig
      ? zufall(LOB) + ' <span style="font-weight:600">+' + plus + (runde.folge >= 3 ? ' 🔥' : '') + '</span>'
      : zufall(TROST);
    const sheet = sheetZeigen(`
      <div class="sheet-titel">${titel}</div>
      <div class="loesung">${loesungHtml}</div>
      ${a.erklaerung ? '<p>' + esc(a.erklaerung) + '</p>' : ''}
      ${merksatzHtml(a)}
      <button class="btn btn-primaer btn-gross" id="weiter">${runde.idx + 1 < runde.aufgaben.length ? 'Weiter' : 'Zum Ergebnis'}</button>
    `, richtig ? 'gut' : 'falsch');
    const w = $('#weiter', sheet);
    w.focus({ preventScroll: true });
    w.addEventListener('click', () => {
      runde.idx++;
      if (runde.idx < runde.aufgaben.length) zeigeAufgabe(); else zeigeRundenende();
    });
  }

  /* ----- Modus 1: das oder dass ----- */
  function modusDasDass(a, ziel) {
    const teile = lueckenTeile(a.satz);
    const luecken = teile.filter((t) => t.luecke);
    const gewaehlt = [];
    function satzHtml(ergebnis) {
      let n = 0;
      return teile.map((t) => {
        if (t.text) return esc(t.text);
        const i = n++; let inhalt = '…'; let kl = '';
        if (gewaehlt[i] !== undefined) inhalt = istGross(t.luecke) ? ersterGross(gewaehlt[i]) : gewaehlt[i];
        if (i === gewaehlt.length && !ergebnis) kl = ' aktiv';
        if (ergebnis) kl = gewaehlt[i] === t.luecke.toLowerCase() ? ' gut' : ' falsch';
        return '<span class="luecke' + kl + '">' + esc(inhalt) + '</span>';
      }).join('');
    }
    ziel.innerHTML = `<div class="satz" id="satz">${satzHtml()}</div>
      <div class="optionen zwei"><button class="btn option" data-w="das">das</button><button class="btn option" data-w="dass">dass</button></div>`;
    $$('[data-w]', ziel).forEach((b) => b.addEventListener('click', () => {
      if (gewaehlt.length >= luecken.length) return;
      gewaehlt.push(b.dataset.w);
      const fertig = gewaehlt.length === luecken.length;
      $('#satz', ziel).innerHTML = satzHtml(fertig);
      if (!fertig) return;
      $$('[data-w]', ziel).forEach((x) => (x.disabled = true));
      const richtig = luecken.every((l, i) => l.luecke.toLowerCase() === gewaehlt[i]);
      ausgewertet(a, richtig, loesungsSatz(a.satz));
    }));
  }

  /* ----- Modus 2: Komma-Jagd ----- */
  function modusKomma(a, ziel) {
    const roh = a.satz.trim().split(/\s+/);
    const woerter = roh.map((w) => w.replace(/,$/, ''));
    const soll = new Set(); roh.forEach((w, i) => { if (/,$/.test(w) && i < roh.length - 1) soll.add(i); });
    const gesetzt = new Set();
    ziel.innerHTML = '<div class="woerter">' + woerter.map((w, i) =>
      '<span class="wg"><span class="wort">' + esc(w) + '</span>' + (i < woerter.length - 1 ? '<button class="spalt" data-i="' + i + '" aria-label="Komma nach ' + esc(w) + '"></button>' : '') + '</span>'
    ).join('') + '</div><button class="btn btn-primaer btn-gross" id="pruefen">Kein Komma – prüfen</button>';
    const knopf = $('#pruefen', ziel);
    $$('.spalt', ziel).forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      if (gesetzt.has(i)) { gesetzt.delete(i); b.classList.remove('an'); b.innerHTML = ''; }
      else { gesetzt.add(i); b.classList.add('an'); b.innerHTML = '<span>,</span>'; }
      knopf.textContent = gesetzt.size ? 'Prüfen' : 'Kein Komma – prüfen';
    }));
    knopf.addEventListener('click', () => {
      knopf.remove();
      let richtig = gesetzt.size === soll.size;
      $$('.spalt', ziel).forEach((b) => {
        const i = +b.dataset.i; b.disabled = true;
        if (gesetzt.has(i) && soll.has(i)) b.classList.add('gut');
        else if (gesetzt.has(i)) { b.classList.add('falsch'); richtig = false; }
        else if (soll.has(i)) { b.classList.add('fehlt', 'gezeigt'); b.innerHTML = '<span>,</span>'; richtig = false; }
      });
      ziel.insertAdjacentHTML('beforeend', '<div class="legende"><span><i style="background:var(--gut)"></i>richtig</span><span><i style="background:var(--falsch)"></i>zu viel</span><span><i style="background:var(--hinweis)"></i>fehlt</span></div>');
      const loesung = soll.size
        ? esc(a.satz).replace(/,(?=\s)/g, '<mark>,</mark>')
        : esc(a.satz) + '<br><span class="leise">In diesen Satz gehört kein Komma.</span>';
      ausgewertet(a, richtig, loesung);
    });
  }

  /* ----- Modus 3: Groß oder klein ----- */
  function modusGross(a, ziel) {
    const woerter = a.satz.trim().split(/\s+/);
    const info = woerter.map((w, i) => ({
      w,
      fest: i === 0 || /[.!?]$/.test(woerter[i - 1]),
      soll: istGross(w),
      klein: w.toLocaleLowerCase('de-DE'),
      an: false
    }));
    const zeige = (x) => (x.an ? (x.soll ? x.w : ersterGross(x.klein)) : x.klein);
    ziel.innerHTML = '<div class="tipp-woerter">' + info.map((x, i) => x.fest
      ? '<span class="tipp fest">' + esc(x.w) + '</span>'
      : '<button class="tipp" data-i="' + i + '">' + esc(x.klein) + '</button>').join('') +
      '</div><button class="btn btn-primaer btn-gross" id="pruefen">Prüfen</button>';
    $$('.tipp[data-i]', ziel).forEach((b) => b.addEventListener('click', () => {
      const x = info[+b.dataset.i]; x.an = !x.an;
      b.classList.toggle('an', x.an); b.textContent = zeige(x);
    }));
    $('#pruefen', ziel).addEventListener('click', () => {
      $('#pruefen', ziel).remove();
      let richtig = true;
      $$('.tipp[data-i]', ziel).forEach((b) => {
        const x = info[+b.dataset.i]; b.disabled = true; b.classList.remove('an');
        if (x.an && x.soll) b.classList.add('gut');
        else if (x.an) { b.classList.add('falsch'); richtig = false; }
        else if (x.soll) { b.classList.add('fehlt'); b.textContent = x.w; richtig = false; }
      });
      ziel.insertAdjacentHTML('beforeend', '<div class="legende"><span><i style="background:var(--gut)"></i>richtig groß</span><span><i style="background:var(--falsch)"></i>muss klein</span><span><i style="background:var(--hinweis)"></i>muss groß</span></div>');
      const loesung = info.map((x) => (x.soll && !x.fest ? '<mark>' + esc(x.w) + '</mark>' : esc(x.w))).join(' ');
      ausgewertet(a, richtig, loesung);
    });
  }

  /* ----- Modus 4: Satz retten ----- */
  function modusRetten(a, ziel) {
    const falsch = mischen(a.falsch || []).slice(0, Math.max(1, 4 - a.richtig.length));
    const optionen = mischen(a.richtig.concat(falsch));
    ziel.innerHTML = '<div class="kaputt">' + esc(a.satz) + '</div><div class="optionen">' +
      optionen.map((o, i) => '<button class="btn option" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div>';
    $$('.option', ziel).forEach((b) => b.addEventListener('click', () => {
      const gewaehlt = optionen[+b.dataset.i];
      const richtig = a.richtig.includes(gewaehlt);
      $$('.option', ziel).forEach((x) => {
        x.disabled = true;
        if (a.richtig.includes(optionen[+x.dataset.i])) x.classList.add('gut');
      });
      if (!richtig) b.classList.add('falsch');
      const loesung = (a.richtig.length > 1 ? 'Beide Lösungen sind richtig:<br>' : 'Richtig ist:<br>') +
        a.richtig.map((r) => '<mark>' + esc(r) + '</mark>').join('<br>');
      ausgewertet(a, richtig, loesung);
    }));
  }

  /* ----- Modus 5: Das richtige Wort ----- */
  function modusWahl(a, ziel) {
    const teile = lueckenTeile(a.satz);
    const loesungWort = (teile.find((t) => t.luecke) || {}).luecke;
    const optionen = mischen(a.optionen);
    const kurz = optionen.every((o) => o.length <= 14);
    const satzHtml = (wert, kl) => teile.map((t) => (t.text ? esc(t.text) : '<span class="luecke ' + (kl || 'aktiv') + ((wert || '').length > 16 ? ' lang' : '') + '">' + esc(wert || '…') + '</span>')).join('');
    ziel.innerHTML = '<div class="satz" id="satz">' + satzHtml() + '</div><div class="optionen ' + (kurz ? 'kurz' : '') + '">' +
      optionen.map((o, i) => '<button class="btn option" data-i="' + i + '">' + esc(o) + '</button>').join('') + '</div>';
    $$('.option', ziel).forEach((b) => b.addEventListener('click', () => {
      const gewaehlt = optionen[+b.dataset.i];
      const richtig = gewaehlt === loesungWort;
      $$('.option', ziel).forEach((x) => { x.disabled = true; if (optionen[+x.dataset.i] === loesungWort) x.classList.add('gut'); });
      if (!richtig) b.classList.add('falsch');
      $('#satz', ziel).innerHTML = satzHtml(gewaehlt, richtig ? 'gut' : 'falsch');
      ausgewertet(a, richtig, loesungsSatz(a.satz));
    }));
  }

  /* ---------- Rundenende ---------- */
  function zeigeRundenende() {
    const n = runde.aufgaben.length; const r = runde.richtig; const q = prozent(r, n);
    if (runde.typ === 'tages') S.rundeFertig();
    const bonus = runde.typ === 'tages' ? 20 : 0;
    if (bonus) S.punkteDazu(bonus);
    const emoji = q >= 90 ? '🏆' : q >= 70 ? '🌟' : q >= 50 ? '💪' : '🌱';
    const satz = q >= 90 ? 'Hervorragend! Das sitzt richtig gut.' : q >= 70 ? 'Sehr gut! Du wirst immer sicherer.' : q >= 50 ? 'Gut gemacht! Mit jeder Runde wird es leichter.' : 'Super, dass du drangeblieben bist! Die schweren Aufgaben kommen bald wieder – so lernst du sie.';
    const schwach = Object.keys(runde.kats).map((k) => ({ k, ...runde.kats[k] })).filter((x) => x.r < x.n).sort((x, y) => (x.r / x.n) - (y.r / y.n)).slice(0, 2);
    const typ = runde.typ; const filter = runde.filter;
    zeigen(`
      <div class="ende">
        <div class="gross">${emoji}</div>
        <h1>Runde geschafft!</h1>
        <p class="leise">${satz}</p>
        <div class="karte">
          <div class="zahl">${r} / ${n}</div>
          <p class="leise">richtig beantwortet</p>
          <div class="balken gut" style="margin:6px 0 14px"><i style="width:${q}%"></i></div>
          <div class="reihe">
            <div><b>+${runde.punkte + bonus}</b><div class="leise">Punkte${bonus ? ' (inkl. Bonus)' : ''}</div></div>
            <div><b>${runde.besteFolge}</b><div class="leise">beste Folge</div></div>
            <div><b>🔥 ${S.serie()}</b><div class="leise">${S.serie() === 1 ? 'Tag' : 'Tage'} in Folge</div></div>
          </div>
        </div>
        ${schwach.length ? '<div class="karte" style="text-align:left"><b>Hier lohnt sich Üben:</b><ul style="margin:8px 0 0;padding-left:20px">' + schwach.map((x) => '<li>' + esc(DATEN.kategorien[x.k].name) + '</li>').join('') + '</ul></div>' : ''}
        <button class="btn btn-primaer btn-gross" id="nochmal" style="margin-bottom:10px">Noch eine Runde</button>
        <button class="btn" id="heim">Zur Startseite</button>
      </div>
    `);
    if (q >= 60) konfetti();
    $('#nochmal').addEventListener('click', () => rundeStarten(typ, filter));
    $('#heim').addEventListener('click', zeigeStart);
  }

  function konfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'konfetti';
    const farben = ['#2e5ce6', '#ffc83d', '#17905a', '#7048d6', '#ff7a7a'];
    for (let i = 0; i < 40; i++) {
      const t = document.createElement('i');
      t.style.left = Math.random() * 100 + '%'; t.style.background = zufall(farben);
      t.style.animationDelay = Math.random() * 0.6 + 's'; t.style.animationDuration = 2 + Math.random() * 1.5 + 's';
      box.appendChild(t);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
  }

  /* ---------- Fehlerdetektiv ---------- */
  function zeigeDetektivListe() {
    const d = S.daten.detektiv;
    zeigen(`
      <button class="zurueck" id="zurueck">‹ Start</button>
      <h1>🔍 Fehlerdetektiv</h1>
      <p class="leise">Prüfungsmodus: In jedem Text stecken 5 bis 10 Fehler – genau die Fehlerarten, die du übst. Tippe die falschen Stellen an und wähle die Korrektur.</p>
      <div class="karte"><label class="schalter"><span>⏱️ Mit Timer (5 Minuten)</span><input type="checkbox" id="timer" ${S.einstellung('timer') ? 'checked' : ''}></label></div>
      <div class="text-liste">
        ${DATEN.detektiv.map((t, i) => {
          const b = d[t.id] && d[t.id].bester;
          return '<button class="btn" data-i="' + i + '"><span>' + esc(t.titel) + '<br><small>' + esc(t.thema || '') + '</small></span><small>' + (b ? '✓ ' + b.gefunden + '/' + b.gesamt : 'neu') + '</small></button>';
        }).join('')}
      </div>
    `);
    $('#zurueck').addEventListener('click', zeigeStart);
    $('#timer').addEventListener('change', (e) => S.einstellung('timer', e.target.checked));
    $$('[data-i]').forEach((b) => b.addEventListener('click', () => zeigeDetektiv(DATEN.detektiv[+b.dataset.i])));
  }

  /** Text in Einheiten zerlegen: normale Wörter und [falsch|richtig|...] */
  function detektivEinheiten(text) {
    const einheiten = []; const re = /\[([^\]]+)\]|[^\s[]+/g; let m;
    while ((m = re.exec(text))) {
      const leer = m.index > 0 && /\s/.test(text[m.index - 1]);
      if (m[1] !== undefined) {
        const teile = m[1].split('|');
        const katTeil = teile.find((t, i) => i >= 2 && t.startsWith('#'));
        einheiten.push({
          text: teile[0], richtig: teile[1], fehler: true, leer,
          ablenker: teile.slice(2).filter((t) => !t.startsWith('#')),
          kat: katTeil ? katTeil.slice(1) : fehlerKategorie(teile[0], teile[1])
        });
      } else if (!leer && einheiten.length && !/\p{L}|\d/u.test(m[0])) {
        // Satzzeichen direkt nach einem Wort (z. B. „[würde|Würde].“) gehört zu diesem Wort
        const v = einheiten[einheiten.length - 1];
        v.text += m[0];
        if (v.fehler) { v.richtig += m[0]; v.ablenker = v.ablenker.map((x) => x + m[0]); }
      } else einheiten.push({ text: m[0], fehler: false, leer });
    }
    return einheiten;
  }

  function fehlerKategorie(f, r) {
    const nurWort = (s) => s.replace(/[.,;:!?]/g, '').toLowerCase();
    const dd = (s) => nurWort(s).replace(/dass/g, 'das');
    if (/\bdass?\b/i.test(f) && /\bdass?\b/i.test(r) && dd(f) === dd(r) && nurWort(f) !== nurWort(r)) return 'das-dass';
    if (/\.\s/.test(f) && /,\s/.test(r)) return 'nebensatz';
    if (nurWort(f) === nurWort(r)) {
      const kf = (f.match(/,/g) || []).length; const kr = (r.match(/,/g) || []).length;
      if (kf > kr) return 'komma-zuviel';
      if (kr > kf) return 'komma-fehlt';
      return istGross(r) ? 'nomen-klein' : 'falsch-gross';
    }
    if (/^was$/.test(nurWort(f))) return 'relativ';
    return 'wortwahl';
  }

  const FAMILIEN = [
    ['ein', 'eine', 'einen', 'einem', 'einer', 'eines'],
    ['der', 'die', 'das', 'dem', 'den', 'was'],
    ['kein', 'keine', 'keinen', 'keinem', 'keiner', 'keines'],
    ['wenige', 'weniger'], ['weil', 'dadurch', 'denn'], ['sollte', 'sollten'], ['ist', 'sind'], ['hat', 'haben'],
    ['in dem', 'indem']
  ];
  /** Auswahl an Korrekturen für eine angetippte Stelle */
  function varianten(e) {
    const w = e.text; const set = new Set();
    const end = (w.match(/[.,;:!?]+$/) || [''])[0]; const kern = w.slice(0, w.length - end.length);
    set.add(istGross(w) ? ersterKlein(w) : ersterGross(w));
    if (end === ',') set.add(kern); else if (!end) set.add(w + ',');
    if (end === '.') set.add(kern + ',');
    if (/\bdass\b/i.test(w)) set.add(w.replace(/\b(d)ass\b/i, '$1as')); else if (/\bdas\b/i.test(w)) set.add(w.replace(/\b(d)as\b/i, '$1ass'));
    const fam = FAMILIEN.find((f) => f.includes(kern.toLowerCase()));
    if (fam) mischen(fam).slice(0, 4).forEach((x) => set.add((istGross(kern) ? ersterGross(x) : x) + end));
    set.delete(w);
    let liste = Array.from(set);
    if (e.fehler) {
      liste = liste.filter((x) => x !== e.richtig);
      const extra = e.ablenker.filter((x) => x !== w && x !== e.richtig);
      liste = extra.concat(mischen(liste)).slice(0, 2);
      liste.push(e.richtig);
    } else liste = mischen(liste).slice(0, 3);
    return mischen(liste);
  }

  function zeigeDetektiv(t) {
    const einheiten = detektivEinheiten(t.text);
    const markiert = new Map();
    const mitTimer = S.einstellung('timer');
    let rest = 300; let vorbei = false;
    zeigen(`
      <div class="uebung-kopf">
        <button class="icon-btn" id="abbrechen" aria-label="Zurück">✕</button>
        <div style="flex:1"><b>${esc(t.titel)}</b></div>
        ${mitTimer ? '<div class="timer" id="timer">5:00</div>' : ''}
      </div>
      <div class="hinweis-box">Tippe auf ein Wort, das falsch ist, und wähle die Korrektur. Fehlende Kommas: Tippe auf das Wort <b>vor</b> der Lücke.</div>
      <div class="karte"><div class="detektiv-text" id="text"></div></div>
      <p class="leise mitte" id="zaehler">Noch nichts markiert</p>
      <button class="btn btn-primaer btn-gross" id="auswerten">Auswerten</button>
    `);
    const textEl = $('#text');
    function malen() {
      textEl.innerHTML = einheiten.map((e, i) => (e.leer ? ' ' : '') +
        '<button class="dw' + (markiert.has(i) ? ' markiert' : '') + '" data-i="' + i + '">' + esc(markiert.has(i) ? markiert.get(i) : e.text) + '</button>').join('');
      $('#zaehler').textContent = markiert.size ? markiert.size + (markiert.size === 1 ? ' Stelle' : ' Stellen') + ' markiert' : 'Noch nichts markiert';
    }
    malen();
    textEl.addEventListener('click', (ev) => {
      const b = ev.target.closest('.dw'); if (!b || vorbei) return;
      const i = +b.dataset.i; const e = einheiten[i];
      const opts = varianten(e);
      const sheet = sheetZeigen(`
        <div class="sheet-titel">Wie ist es richtig?</div>
        <p class="leise">Angetippt: <b>${esc(e.text)}</b></p>
        <div class="optionen">${opts.map((o, k) => '<button class="btn option' + (markiert.get(i) === o ? ' gut' : '') + '" data-k="' + k + '">' + esc(o) + '</button>').join('')}</div>
        <div class="reihe" style="margin-top:12px">
          ${markiert.has(i) ? '<button class="btn" id="kein">Doch kein Fehler</button>' : ''}
          <button class="btn" id="zu">Abbrechen</button>
        </div>`, '', true);
      $$('[data-k]', sheet).forEach((x) => x.addEventListener('click', () => { markiert.set(i, opts[+x.dataset.k]); sheetZu(); malen(); }));
      if ($('#kein', sheet)) $('#kein', sheet).addEventListener('click', () => { markiert.delete(i); sheetZu(); malen(); });
      $('#zu', sheet).addEventListener('click', sheetZu);
    });
    $('#abbrechen').addEventListener('click', () => {
      if (!markiert.size || vorbei || confirm('Text verlassen? Deine Markierungen gehen verloren.')) zeigeDetektivListe();
    });
    $('#auswerten').addEventListener('click', () => auswerten(false));
    if (mitTimer) {
      timerId = setInterval(() => {
        rest--; const el = $('#timer'); if (!el) return stoppeTimer();
        el.textContent = Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
        if (rest <= 60) el.classList.add('knapp');
        if (rest <= 0) { stoppeTimer(); auswerten(true); }
      }, 1000);
    }

    function auswerten(zeitUm) {
      stoppeTimer(); sheetZu(); vorbei = true;
      let gut = 0; let halb = 0; let ueber = 0; let zuviel = 0;
      const liste = []; const fehlKats = new Set();
      einheiten.forEach((e, i) => {
        const m = markiert.get(i);
        if (e.fehler) {
          let status;
          if (m === e.richtig) { status = 'gut'; gut++; }
          else if (markiert.has(i)) { status = 'halb'; halb++; fehlKats.add(e.kat); }
          else { status = 'uebersehen'; ueber++; fehlKats.add(e.kat); }
          e.status = status;
          if (DATEN.kategorien[e.kat]) S.katZaehlen(e.kat, status === 'gut');
          liste.push(e);
        } else if (markiert.has(i)) { e.status = 'zuviel'; zuviel++; }
      });
      const gesamt = gut + halb + ueber;
      const punkte = Math.max(0, gut * 10 + halb * 5 - zuviel * 3);
      S.punkteDazu(punkte); S.sichern();
      S.detektivFertig(t.id, { gefunden: gut + halb, gesamt, zuviel, punkte });
      const icon = { gut: '✅', halb: '🟠', uebersehen: '❌' };
      const beschr = { gut: 'gefunden und richtig verbessert', halb: 'gefunden, aber falsch verbessert', uebersehen: 'übersehen' };
      textEl.innerHTML = einheiten.map((e, i) => {
        let kl = ''; let inhalt = e.text;
        if (e.status === 'gut' || e.status === 'halb') { kl = e.status; inhalt = e.richtig; }
        else if (e.status === 'uebersehen') { kl = 'uebersehen'; inhalt = e.richtig; }
        else if (e.status === 'zuviel') kl = 'zuviel';
        return (e.leer ? ' ' : '') + '<span class="dw ' + kl + '">' + esc(inhalt) + '</span>';
      }).join('');
      $('#zaehler').remove(); $('#auswerten').remove();
      $('.hinweis-box').outerHTML = zeitUm ? '<div class="hinweis-box">⏱️ Die Zeit ist um! Hier ist deine Auswertung.</div>' : '';
      app.insertAdjacentHTML('beforeend', `
        <div class="ergebnis">
          <div class="e-gut"><b>${gut + halb}/${gesamt}</b><small>gefunden</small></div>
          <div class="e-falsch"><b>${ueber}</b><small>übersehen</small></div>
          <div class="e-hinweis"><b>${zuviel}</b><small>zu viel markiert</small></div>
        </div>
        <div class="karte">
          <b>Alle Fehler im Text</b>
          <ul class="fehler-liste">${liste.map((e) => '<li>' + icon[e.status] + ' <span class="alt">' + esc(e.text) + '</span> → <span class="neu">' + esc(e.richtig) + '</span><br><span class="leise">' + beschr[e.status] + (DATEN.kategorien[e.kat] ? ' · ' + esc(DATEN.kategorien[e.kat].name) : '') + '</span></li>').join('')}</ul>
          ${zuviel ? '<p class="leise" style="margin-top:10px">Gepunktet unterstrichen: Diese Stellen waren schon richtig.</p>' : ''}
        </div>
        ${fehlKats.size ? '<div class="karte"><b>Merksätze für dich</b>' + Array.from(fehlKats).filter((k) => DATEN.kategorien[k]).map((k) => merksatzHtml({ kat: k })).join('') + '</div>' : ''}
        <div class="karte mitte"><div class="zahl" style="font-size:1.8rem;font-weight:800;color:var(--primaer)">+${punkte} Punkte</div></div>
        <button class="btn btn-primaer btn-gross" id="weiter" style="margin-bottom:10px">Nächster Text</button>
        <button class="btn" id="liste">Zur Textauswahl</button>
      `);
      if (gesamt && (gut + halb) / gesamt >= 0.7 && zuviel <= 1) konfetti();
      const naechster = DATEN.detektiv[(DATEN.detektiv.indexOf(t) + 1) % DATEN.detektiv.length];
      $('#weiter').addEventListener('click', () => zeigeDetektiv(naechster));
      $('#liste').addEventListener('click', zeigeDetektivListe);
    }
  }
  function stoppeTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  /* ---------- Statistik ---------- */
  function zeigeStatistik() {
    const d = S.daten;
    let n = 0; let r = 0;
    Object.values(d.kat).forEach((k) => { n += k.n; r += k.r; });
    const tage = [];
    for (let i = 13; i >= 0; i--) { const t = S.plusTage(S.heute(), -i); tage.push({ t, ...(d.tage[t] || { n: 0, r: 0 }) }); }
    const max = Math.max(5, ...tage.map((x) => x.n));
    const kisten = [0, 0, 0, 0, 0];
    Object.values(d.karten).forEach((k) => kisten[k.box - 1]++);
    const neu = DATEN.aufgaben.length - Object.keys(d.karten).length;
    zeigen(`
      <button class="zurueck" id="zurueck">‹ Start</button>
      <h1>📊 Statistik</h1>
      <div class="karte">
        <div class="reihe mitte">
          <div><b style="font-size:1.5rem">${n}</b><div class="leise">Antworten</div></div>
          <div><b style="font-size:1.5rem">${prozent(r, n)} %</b><div class="leise">richtig</div></div>
          <div><b style="font-size:1.5rem">🔥 ${S.serie()}</b><div class="leise">Serie (beste ${d.serie.beste})</div></div>
        </div>
      </div>
      <div class="karte">
        <b>Die letzten 14 Tage</b>
        <div class="verlauf">${tage.map((x) => '<div class="tag" title="' + x.t + '"><small>' + (x.n ? prozent(x.r, x.n) + '%' : '') + '</small><div class="saeule' + (x.n ? '' : ' leer') + '" style="height:' + Math.max(3, (x.n / max) * 80) + 'px"></div><small>' + Number(x.t.slice(8)) + '.</small></div>').join('')}</div>
        <p class="leise" style="margin:8px 0 0">Säulenhöhe = Anzahl der Aufgaben, oben die Trefferquote.</p>
      </div>
      <div class="karte">
        <b>Lernkartei (Leitner-Fächer)</b>
        <p class="leise">Richtig beantwortet → ein Fach weiter. Falsch → zurück in Fach 1.</p>
        <div class="kisten">${kisten.map((k, i) => '<div><b>' + k + '</b><small>Fach ' + (i + 1) + '</small></div>').join('')}</div>
        <p class="leise" style="margin:10px 0 0">${neu === 0 ? 'Du hast schon alle Aufgaben gesehen.' : neu === 1 ? '1 Aufgabe hast du noch nie gesehen.' : neu + ' Aufgaben hast du noch nie gesehen.'}</p>
      </div>
      <h2>Trefferquote pro Kategorie</h2>
      <div class="karte">
        ${DATEN.katListe.map((k) => {
          const e = d.kat[k.id]; const q = e ? prozent(e.r, e.n) : 0;
          const fq = S.fehlerquote(k.id, 10);
          const trend = fq === null ? '' : ' · zuletzt ' + Math.round((1 - fq) * 100) + ' %';
          return '<div class="stat-zeile"><div class="oben"><b>' + esc(k.name) + '</b><span class="leise">' + (e ? q + ' % von ' + e.n + trend : 'noch offen') + '</span></div><div class="balken ' + (q >= 80 ? 'gut' : '') + '"><i style="width:' + (e ? q : 0) + '%"></i></div></div>';
        }).join('')}
      </div>
    `);
    $('#zurueck').addEventListener('click', zeigeStart);
  }

  /* ---------- Meine Fehlerliste ---------- */
  function zeigeFehlerliste() {
    const d = S.daten;
    const rang = DATEN.katListe.map((k) => {
      const v = (d.kat[k.id] && d.kat[k.id].verlauf.slice(-20)) || [];
      return { k, fehler: v.filter((x) => x === 0).length, n: v.length };
    }).filter((x) => x.fehler > 0).sort((a, b) => b.fehler / b.n - a.fehler / a.n || b.fehler - a.fehler).slice(0, 5);
    const nachId = {}; DATEN.aufgaben.forEach((a) => (nachId[a.id] = a));
    zeigen(`
      <button class="zurueck" id="zurueck">‹ Start</button>
      <h1>📝 Meine Fehlerliste</h1>
      <p class="leise">Hier stehen die Regeln, bei denen du zuletzt am häufigsten danebenlagst. Lies sie dir vor dem Schreiben kurz durch.</p>
      ${rang.length ? '' : '<div class="karte">Noch keine Fehler gespeichert. Mach eine Runde – dann erscheinen hier deine wichtigsten Merksätze.</div>'}
      ${rang.map((x) => {
        const beispiele = d.zuletztFalsch.map((z) => nachId[z.id]).filter((a) => a && a.kat === x.k.id).slice(0, 2);
        return '<div class="karte"><div class="oben" style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(x.k.name) + '</b><span class="leise">' + x.fehler + ' von ' + x.n + ' falsch</span></div>' +
          merksatzHtml({ kat: x.k.id }) +
          (beispiele.length ? '<p class="leise" style="margin-bottom:4px">Zuletzt falsch:</p><ul style="margin:0 0 12px;padding-left:20px;font-size:.95rem">' + beispiele.map((a) => '<li>' + beispielText(a) + '</li>').join('') + '</ul>' : '') +
          '<button class="btn btn-primaer" data-kat="' + x.k.id + '">Gezielt üben</button></div>';
      }).join('')}
    `);
    $('#zurueck').addEventListener('click', zeigeStart);
    $$('[data-kat]').forEach((b) => b.addEventListener('click', () => rundeStarten('kat', { kat: b.dataset.kat })));
  }
  function beispielText(a) {
    if (a.modus === 'retten') return '<mark>' + esc(a.richtig[0]) + '</mark>';
    if (a.modus === 'dasdass' || a.modus === 'wahl') return loesungsSatz(a.satz);
    return esc(a.satz);
  }

  /* ---------- Einstellungen ---------- */
  function zeigeEinstellungen() {
    const seg = (name, werte) => '<div class="segment" data-name="' + name + '">' + werte.map(([w, l]) =>
      '<button data-w="' + w + '" class="' + (String(S.einstellung(name)) === String(w) ? 'an' : '') + '">' + l + '</button>').join('') + '</div>';
    zeigen(`
      <button class="zurueck" id="zurueck">‹ Start</button>
      <h1>⚙️ Einstellungen</h1>
      <h2>Darstellung</h2>
      ${seg('theme', [['auto', 'Automatisch'], ['hell', 'Hell'], ['dunkel', 'Dunkel']])}
      <h2>Aufgaben pro Tagesrunde</h2>
      ${seg('rundengroesse', [[10, '10'], [15, '15'], [20, '20']])}
      <h2>Prüfungsdatum (freiwillig)</h2>
      <div class="karte"><input type="date" id="pruefung" value="${esc(S.einstellung('pruefung') || '')}" style="font:inherit;width:100%;min-height:48px;border-radius:12px;border:1px solid var(--linie);background:var(--karte);color:var(--text);padding:8px 12px"></div>
      <h2>Daten</h2>
      <div class="karte">
        <p class="leise">Dein Fortschritt wird nur auf diesem Gerät gespeichert. Es gibt kein Konto und es werden keine Daten verschickt.</p>
        <button class="btn" id="reset" style="color:var(--falsch)">Fortschritt löschen</button>
      </div>
      <p class="leise mitte">${DATEN.aufgaben.length} Aufgaben · ${DATEN.detektiv.length} Detektiv-Texte</p>
    `);
    $('#zurueck').addEventListener('click', zeigeStart);
    $$('.segment').forEach((s) => s.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const name = s.dataset.name; const w = name === 'rundengroesse' ? +b.dataset.w : b.dataset.w;
      S.einstellung(name, w); if (name === 'theme') themeAnwenden();
      $$('button', s).forEach((x) => x.classList.toggle('an', x === b));
    }));
    $('#pruefung').addEventListener('change', (e) => S.einstellung('pruefung', e.target.value || null));
    $('#reset').addEventListener('click', () => {
      if (confirm('Wirklich den ganzen Fortschritt löschen? Das kann man nicht rückgängig machen.')) { S.zuruecksetzen(); zeigeStart(); }
    });
  }

  /** Fehlerhafte Aufgaben (z. B. nach eigenem Ergänzen) überspringen statt abzustürzen */
  function aufgabeOk(a) {
    const luecken = (a.satz.match(/\[[^\]]+\]/g) || []).map((x) => x.slice(1, -1));
    let ok = !!a.id && typeof a.satz === 'string';
    if (a.modus === 'dasdass') ok = ok && luecken.length > 0 && luecken.every((l) => /^dass?$/i.test(l));
    if (a.modus === 'wahl') ok = ok && luecken.length === 1 && Array.isArray(a.optionen) && a.optionen.includes(luecken[0]);
    if (a.modus === 'retten') ok = ok && Array.isArray(a.richtig) && a.richtig.length > 0;
    if (!ok) console.warn('Aufgabe übersprungen, bitte prüfen:', a.id, a.satz);
    return ok;
  }

  /* ---------- Start der App ---------- */
  async function laden() {
    themeAnwenden();
    try {
      const res = await fetch('data/uebungen.json');
      const j = await res.json();
      const kategorien = {}; j.kategorien.forEach((k) => (kategorien[k.id] = k));
      DATEN = {
        kategorien, katListe: j.kategorien, detektiv: j.detektiv || [],
        aufgaben: j.aufgaben.filter((a) => kategorien[a.kat]).map((a) => Object.assign({ modus: kategorien[a.kat].modus, stufe: 2 }, a)).filter(aufgabeOk)
      };
      zeigeStart();
    } catch (e) {
      app.innerHTML = '<div class="karte" style="margin-top:30vh">Die Übungen konnten nicht geladen werden. Bitte öffne die App einmal mit Internet.<br><small class="leise">' + esc(e.message) + '</small></div>';
    }
  }
  laden();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  // Für Tests im Browser
  window.KommaCo = { get daten() { return DATEN; }, rundeStarten, zeigeStart };
})();
