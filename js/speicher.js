/* Speicher: Fortschritt nur lokal im Browser (localStorage). Nichts geht an einen Server. */
(function () {
  'use strict';
  const SCHLUESSEL = 'komma-co-fortschritt-v1';
  // Leitner-Fächer 1–5: nach wie vielen Tagen eine Aufgabe wiederkommt
  const ABSTAND = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };

  function heute(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function plusTage(tag, n) {
    const [j, m, t] = tag.split('-').map(Number);
    return heute(new Date(j, m - 1, t + n));
  }

  function leer() {
    return {
      v: 1,
      einstellungen: { theme: 'auto', rundengroesse: 15, timer: false },
      karten: {},      // id -> { box, faellig, n, r }
      kat: {},         // katId -> { n, r, verlauf: [1,0,...] }
      tage: {},        // 'JJJJ-MM-TT' -> { n, r, runde }
      punkte: 0,
      serie: { aktuell: 0, beste: 0, letzterTag: null },
      zuletztFalsch: [], // [{ id, tag }]
      detektiv: {}     // textId -> { n, bester }
    };
  }

  let s;
  try { s = Object.assign(leer(), JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}')); }
  catch (e) { s = leer(); }
  s.einstellungen = Object.assign(leer().einstellungen, s.einstellungen);

  function sichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch (e) { /* Speicher voll oder privat */ }
  }

  function katEintrag(katId) {
    return s.kat[katId] || (s.kat[katId] = { n: 0, r: 0, verlauf: [] });
  }
  function tagEintrag(tag) {
    return s.tage[tag] || (s.tage[tag] = { n: 0, r: 0, runde: false });
  }

  /** Ergebnis einer Kategorie zählen (ohne Leitner), z. B. aus dem Fehlerdetektiv */
  function katZaehlen(katId, richtig) {
    const k = katEintrag(katId);
    k.n++; if (richtig) k.r++;
    k.verlauf.push(richtig ? 1 : 0);
    if (k.verlauf.length > 40) k.verlauf.shift();
    const t = tagEintrag(heute());
    t.n++; if (richtig) t.r++;
  }

  /** Antwort auf eine Aufgabe speichern und Leitner-Fach anpassen */
  function antwort(aufgabe, richtig) {
    const tag = heute();
    const k = s.karten[aufgabe.id] || { box: 1, faellig: tag, n: 0, r: 0 };
    k.n++;
    if (richtig) {
      k.r++;
      k.box = Math.min(5, k.box + 1);
      k.faellig = plusTage(tag, ABSTAND[k.box]);
    } else {
      k.box = 1;
      k.faellig = tag; // kommt schon in der nächsten Runde wieder
      s.zuletztFalsch = s.zuletztFalsch.filter((z) => z.id !== aufgabe.id);
      s.zuletztFalsch.unshift({ id: aufgabe.id, tag });
      s.zuletztFalsch = s.zuletztFalsch.slice(0, 30);
    }
    k.zuletzt = tag;
    s.karten[aufgabe.id] = k;
    katZaehlen(aufgabe.kat, richtig);
    sichern();
  }

  function punkteDazu(n) { s.punkte = Math.max(0, s.punkte + n); sichern(); }

  /** Tagesrunde abgeschlossen: Serie weiterzählen */
  function rundeFertig() {
    const tag = heute();
    tagEintrag(tag).runde = true;
    const se = s.serie;
    if (se.letzterTag !== tag) {
      se.aktuell = se.letzterTag === plusTage(tag, -1) ? se.aktuell + 1 : 1;
      se.letzterTag = tag;
      se.beste = Math.max(se.beste, se.aktuell);
    }
    sichern();
  }

  /** Aktuelle Serie (0, wenn gestern und heute keine Runde) */
  function serie() {
    const tag = heute();
    const se = s.serie;
    if (se.letzterTag === tag || se.letzterTag === plusTage(tag, -1)) return se.aktuell;
    return 0;
  }

  /** Fehlerquote der letzten Antworten einer Kategorie (0–1), null wenn zu wenig Daten */
  function fehlerquote(katId, anzahl) {
    const k = s.kat[katId];
    if (!k || k.verlauf.length < 3) return null;
    const v = k.verlauf.slice(-(anzahl || 20));
    return v.filter((x) => x === 0).length / v.length;
  }

  /**
   * Aufgaben für eine Runde auswählen.
   * Fällige Aufgaben (Leitner) und neue Aufgaben zuerst, gewichtet nach Kategorie-Gewicht und eigenen Schwächen.
   */
  function rundeWaehlen(aufgaben, kategorien, anzahl) {
    const tag = heute();
    const proKat = Math.max(2, Math.ceil(anzahl / 4));
    const bewertet = aufgaben.map((a) => {
      const kat = kategorien[a.kat] || { gewicht: 1 };
      const k = s.karten[a.id];
      let basis;
      if (!k) basis = 2 * (a.stufe === 1 ? 1.3 : a.stufe === 3 ? 0.75 : 1);
      else if (k.faellig <= tag) basis = 3 + (5 - k.box) * 0.8;
      else basis = 0.15 / k.box;
      const fq = fehlerquote(a.kat);
      const schwaeche = 1 + (fq === null ? 0.5 : fq * 1.5);
      const gewicht = basis * (kat.gewicht || 1) * schwaeche;
      // gewichtetes Ziehen (Efraimidis–Spirakis)
      return { a, schluessel: Math.pow(Math.random(), 1 / gewicht) };
    }).sort((x, y) => y.schluessel - x.schluessel);

    const gewaehlt = []; const zaehler = {};
    for (const b of bewertet) {
      if (gewaehlt.length >= anzahl) break;
      if ((zaehler[b.a.kat] || 0) >= proKat) continue;
      zaehler[b.a.kat] = (zaehler[b.a.kat] || 0) + 1;
      gewaehlt.push(b.a);
    }
    for (const b of bewertet) { // auffüllen, falls zu wenige Kategorien
      if (gewaehlt.length >= anzahl) break;
      if (!gewaehlt.includes(b.a)) gewaehlt.push(b.a);
    }
    // mischen, damit nicht dieselbe Kategorie hintereinander kommt
    for (let i = gewaehlt.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1)); [gewaehlt[i], gewaehlt[j]] = [gewaehlt[j], gewaehlt[i]];
    }
    return gewaehlt;
  }

  function detektivFertig(textId, ergebnis) {
    const d = s.detektiv[textId] || { n: 0, bester: null };
    d.n++;
    if (!d.bester || ergebnis.punkte > d.bester.punkte) d.bester = ergebnis;
    s.detektiv[textId] = d;
    sichern();
  }

  function einstellung(name, wert) {
    if (wert === undefined) return s.einstellungen[name];
    s.einstellungen[name] = wert; sichern();
  }

  function zuruecksetzen() {
    const e = s.einstellungen; s = leer(); s.einstellungen = e; sichern();
  }

  window.Speicher = {
    heute, plusTage, antwort, punkteDazu, rundeFertig, serie, fehlerquote, rundeWaehlen,
    katZaehlen, detektivFertig, einstellung, zuruecksetzen, sichern,
    get daten() { return s; }
  };
})();
