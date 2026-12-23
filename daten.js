// Gemeinsame Leiste für alle Seiten: Navigation + Daten laden/sichern (eine Stelle für alle Dateien).
// - "Datei laden" (oder Datei auf die Seite ziehen) erkennt selbst, ob es eine Stichtag-Datei
//   (wird ergänzt) oder eine komplette Sicherung (ersetzt alles, mit Rückfrage) ist.
// - Vor jedem Import wird der bisherige Stand gemerkt → "Rückgängig".
(() => {
  const KEY = 'web3u-pl-tracker-v2', SAVED = 'web3u-pl-tracker-letzte-sicherung', UNDO = 'web3u-pl-tracker-v2-vor-import', NOTE = 'web3u-pl-tracker-meldung';
  const PAGES = [['index.html', 'P/L'], ['bestaende.html', 'Bestände'], ['bots.html', 'Bots'], ['copy-trader.html', 'Copy Trader']];
  const r2 = (x) => Math.round(x * 100) / 100;
  const numOrNull = (s) => (s === '' || s === null || s === undefined || !isFinite(+s) ? null : r2(+s));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Array.isArray(s.konten) ? s : null; } catch { return null; } };
  const hasData = (s) => !!s && (arr(s.staende).length || arr(s.flows).length || arr(s.bots).length);

  // ---------- Stichtag ergänzen: fügt hinzu bzw. ersetzt nur, was in der Datei steht ----------
  function mergeStichtag(cur, add) {
    const out = { ...cur, konten: [...arr(cur.konten)], staende: [...arr(cur.staende)], flows: [...arr(cur.flows)], bestaende: [...arr(cur.bestaende)], bots: [...arr(cur.bots)], botStaende: [...arr(cur.botStaende)] };
    const n = { konten: 0, staende: 0, bestaende: 0, flows: 0, doppelt: 0, bots: 0, botWerte: 0, aktualisiert: 0 };
    for (const k of arr(add.konten)) if (k && k.id && !out.konten.some((x) => x.id === k.id)) { out.konten.push({ id: k.id, wallet: String(k.wallet || ''), name: String(k.name || k.id) }); n.konten++; }
    const known = new Set(out.konten.map((k) => k.id));
    const fehlt = new Set();
    const okRow = (r) => {
      if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r.datum)) return false;
      if (!known.has(r.konto)) { if (r.konto) fehlt.add(r.konto); return false; }
      return true;
    };
    for (const st of arr(add.staende)) {
      if (!okRow(st) || !isFinite(+st.wert)) continue;
      out.staende = out.staende.filter((x) => !(x.konto === st.konto && x.datum === st.datum));
      out.staende.push({ id: st.id || uid(), datum: st.datum, konto: st.konto, wert: r2(+st.wert), upnl: numOrNull(st.upnl), fees: numOrNull(st.fees), funding: numOrNull(st.funding), notiz: String(st.notiz || '') });
      n.staende++;
    }
    const neu = arr(add.bestaende).filter((b) => okRow(b) && isFinite(+b.wert));
    const keys = new Set(neu.map((b) => b.konto + '|' + b.datum));
    out.bestaende = out.bestaende.filter((b) => !keys.has(b.konto + '|' + b.datum));
    for (const b of neu) { out.bestaende.push({ ...b, id: b.id || uid(), wert: r2(+b.wert) }); n.bestaende++; }
    const sig = (f) => [f.datum, f.art, f.konto, f.ziel || '', r2(+f.betrag)].join('|');
    const have = new Set(out.flows.map(sig));
    for (const f of arr(add.flows)) {
      if (!okRow(f) || !(+f.betrag > 0) || !['Einzahlung', 'Auszahlung', 'Altbestand', 'Umbuchung'].includes(f.art)) continue;
      if (f.art === 'Umbuchung' && !known.has(f.ziel)) { fehlt.add(f.ziel); continue; }
      if (have.has(sig(f))) {
        const ex = out.flows.find((x) => sig(x) === sig(f));
        if (ex && (f.airdrop !== undefined && !!f.airdrop !== !!ex.airdrop || (f.notiz && f.notiz !== ex.notiz))) {
          out.flows = out.flows.map((x) => (x === ex ? { ...x, airdrop: !!f.airdrop || undefined, notiz: f.notiz ? String(f.notiz) : x.notiz } : x)); n.aktualisiert++;
        } else n.doppelt++;
        continue;
      }
      const e = { id: f.id || uid(), datum: f.datum, art: f.art, konto: f.konto, betrag: r2(+f.betrag), notiz: String(f.notiz || '') };
      if (f.art === 'Umbuchung') e.ziel = f.ziel; else e.eur = numOrNull(f.eur);
      if (f.art === 'Altbestand' && f.airdrop) e.airdrop = true;
      out.flows.push(e); have.add(sig(f)); n.flows++;
    }
    for (const b of arr(add.bots)) {
      if (!b || !b.id || !b.markt || !known.has(b.konto)) { if (b && b.konto && !known.has(b.konto)) fehlt.add(b.konto); continue; }
      out.bots = out.bots.filter((x) => x.id !== b.id).concat({ ...b }); n.bots++;
    }
    const botIds = new Set(out.bots.map((b) => b.id));
    for (const w of arr(add.botStaende)) {
      if (!w || !/^\d{4}-\d{2}-\d{2}$/.test(w.datum) || !botIds.has(w.bot)) continue;
      out.botStaende = out.botStaende.filter((x) => !(x.bot === w.bot && x.datum === w.datum)).concat({ id: w.id || uid(), datum: w.datum, bot: w.bot, fees: numOrNull(w.fees) }); n.botWerte++;
    }
    return { out, n, fehlt: [...fehlt] };
  }

  // Komplette Sicherung (Version 2) – Version-1-Sicherungen wandelt die P/L-Seite beim Laden um.
  const isBackup = (d) => d && d.typ !== 'stichtag' && Array.isArray(d.staende) && Array.isArray(d.flows) && (Array.isArray(d.konten) || d.version === 1 || d.staende.some((x) => x && x.wallet));

  function write(s, meldung) {
    const prev = localStorage.getItem(KEY);
    try {
      if (prev) localStorage.setItem(UNDO, prev); else localStorage.removeItem(UNDO);
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch { return toast('Speichern fehlgeschlagen (Browser-Speicher voll oder gesperrt).', 'bad'); }
    sessionStorage.setItem(NOTE, JSON.stringify({ text: meldung, undo: true }));
    location.reload();
  }

  async function importFile(file) {
    let d;
    try { d = JSON.parse(await file.text()); } catch { return toast(`„${file.name}“ ist keine lesbare JSON-Datei.`, 'bad'); }
    if (!d || typeof d !== 'object') return toast(`„${file.name}“ enthält keine Tracker-Daten.`, 'bad');
    const cur = load();

    if (isBackup(d)) {
      const info = `${arr(d.konten).length} Konten, ${d.staende.length} Stände, ${d.flows.length} Buchungen, ${arr(d.bots).length} Bots`;
      if (hasData(cur) && !confirm(`„${file.name}“ ist eine komplette Sicherung (${info}).\n\nSie ERSETZT alle Daten in diesem Browser. Fortfahren?\n(Danach kannst du es mit „Rückgängig“ zurücknehmen.)`)) return;
      if (Array.isArray(d.konten)) { const { version, ...rest } = d; return write(rest, `Sicherung „${file.name}“ geladen: ${info}.`); }
      localStorage.setItem('web3u-pl-tracker-v1', JSON.stringify(d)); localStorage.removeItem(KEY);
      sessionStorage.setItem(NOTE, JSON.stringify({ text: `Alte Sicherung (Version 1) „${file.name}“ geladen.` }));
      return location.replace('index.html');
    }

    const looksLikeTag = d.typ === 'stichtag' || ['staende', 'bestaende', 'flows', 'bots', 'botStaende'].some((k) => Array.isArray(d[k]));
    if (!looksLikeTag) return toast(`„${file.name}“ ist weder eine Sicherung noch eine Stichtag-Datei.`, 'bad');
    if (!cur) return toast('Der Tracker ist in diesem Browser noch leer. Lade zuerst deine Sicherung (z. B. tracker-import-….json), danach die Stichtag-Datei.', 'bad');
    const { out, n, fehlt } = mergeStichtag(cur, d);
    const teile = [
      n.staende && `${n.staende} Stände`, n.bestaende && `${n.bestaende} Bestandspositionen`, n.flows && `${n.flows} Buchungen`,
      n.konten && `${n.konten} Konten`, n.bots && `${n.bots} Bots`, n.botWerte && `${n.botWerte} Bot-Werte`, n.aktualisiert && `${n.aktualisiert} Buchungen aktualisiert`,
    ].filter(Boolean);
    const extra = (n.doppelt ? ` ${n.doppelt} Buchungen waren schon vorhanden.` : '') + (fehlt.length ? ` Übersprungen, unbekannte Konten: ${fehlt.join(', ')}.` : '');
    if (!teile.length) return toast(fehlt.length ? `Nichts übernommen – unbekannte Konten: ${fehlt.join(', ')}.` : `„${file.name}“ enthält nichts Neues.${extra}`, fehlt.length ? 'bad' : '');
    write(out, `Stichtag „${file.name}“ ergänzt: ${teile.join(', ')}.${extra}`);
  }

  function exportBackup() {
    const s = load(); if (!s) return toast('Keine Daten zum Sichern.', 'bad');
    try { localStorage.setItem(SAVED, today()); } catch {}
    const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 2, ...s }, null, 2)], { type: 'application/json' }));
    a.download = `pl-sicherung-${today()}.json`; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    renderStatus();
    toast('Sicherung gespeichert (Download-Ordner). Am besten nach web3-universe/auswertungen/ verschieben.', 'good');
  }

  // ---------- Oberfläche ----------
  const css = `
  .dnav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; margin: 0 0 18px;
    background: var(--panel); border: 1px solid var(--line); border-radius: 10px; position: sticky; top: 8px; z-index: 20; }
  .dnav .tabs { display: flex; gap: 4px; }
  .dnav .tabs a { text-decoration: none; color: var(--muted); padding: 5px 12px; border-radius: 8px; font-weight: 600; }
  .dnav .tabs a:hover { color: var(--fg); background: var(--bg); }
  .dnav .tabs a[aria-current="page"] { color: var(--fg); background: var(--bg); box-shadow: inset 0 -2px 0 var(--c0, var(--fg)); }
  .dnav .io { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .dnav .io .st { font-size: 12px; color: var(--muted); }
  .dnav .io .st.warn { color: var(--warn, #9a6400); }
  .dnav .io button, .dnav .io label { font: inherit; padding: 5px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--fg); cursor: pointer; }
  .dnav .io .main { border-color: var(--fg); background: var(--fg); color: var(--bg); font-weight: 600; }
  .dnav .io :focus-visible { outline: 2px solid var(--c0, var(--fg)); outline-offset: 2px; }
  .dtoast { display: flex; gap: 12px; align-items: center; justify-content: space-between; margin: -8px 0 18px; padding: 10px 14px; border-radius: 10px;
    border: 1px solid var(--line); background: var(--panel); font-size: 13px; }
  .dtoast.good { border-color: var(--good); } .dtoast.bad { border-color: var(--bad); }
  .dtoast button { font: inherit; font-size: 12px; padding: 3px 10px; border-radius: 6px; border: 1px solid var(--line); background: transparent; color: var(--fg); cursor: pointer; white-space: nowrap; }
  .dleer { margin: 0 0 18px; padding: 22px; text-align: center; border: 2px dashed var(--line); border-radius: 10px; color: var(--muted); }
  .dleer b { color: var(--fg); }
  .ddrop { position: fixed; inset: 0; z-index: 50; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,.45); }
  .ddrop div { padding: 30px 40px; border: 3px dashed #fff; border-radius: 14px; color: #fff; font-size: 18px; font-weight: 600; }
  body.dragging .ddrop { display: flex; }`;

  const wrap = document.querySelector('.wrap') || document.body;
  const style = el('style'); style.textContent = css; document.head.append(style);

  const nav = el('nav', 'dnav'); nav.setAttribute('aria-label', 'Seiten und Daten');
  const tabs = el('div', 'tabs');
  const here = (location.pathname.split('/').pop() || 'index.html');
  for (const [href, name] of PAGES) { const a = el('a', '', name); a.href = href; if (href === here) a.setAttribute('aria-current', 'page'); tabs.append(a); }
  const io = el('div', 'io');
  const status = el('span', 'st');
  const lbl = el('label', 'main', 'Datei laden'); lbl.title = 'Stichtag-Datei oder Sicherung (.json) – wird automatisch erkannt. Du kannst die Datei auch einfach auf die Seite ziehen.';
  const inp = el('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.hidden = true; lbl.append(inp);
  lbl.tabIndex = 0; lbl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  inp.addEventListener('change', () => { const f = inp.files[0]; inp.value = ''; if (f) importFile(f); });
  const exp = el('button', '', 'Sicherung speichern'); exp.type = 'button'; exp.addEventListener('click', exportBackup);
  io.append(status, lbl, exp);
  nav.append(tabs, io);
  wrap.prepend(nav);

  function renderStatus() {
    const s = load();
    if (!hasData(s)) { status.textContent = ''; return; }
    const ls = localStorage.getItem(SAVED);
    const alt = ls ? Math.round((Date.parse(today()) - Date.parse(ls)) / 864e5) : null;
    status.textContent = ls ? `Letzte Sicherung: ${alt === 0 ? 'heute' : alt === 1 ? 'gestern' : `vor ${alt} Tagen`}` : 'Noch keine Sicherung';
    status.className = 'st' + (alt === null || alt > 7 ? ' warn' : '');
  }
  renderStatus();

  let toastEl = null;
  function toast(text, kind, undo) {
    if (toastEl) toastEl.remove();
    toastEl = el('div', 'dtoast ' + (kind || '')); toastEl.setAttribute('role', 'status');
    toastEl.append(el('span', '', text));
    const btns = el('span');
    if (undo && localStorage.getItem(UNDO)) {
      const u = el('button', '', 'Rückgängig'); u.type = 'button';
      u.addEventListener('click', () => {
        localStorage.setItem(KEY, localStorage.getItem(UNDO)); localStorage.removeItem(UNDO);
        sessionStorage.setItem(NOTE, JSON.stringify({ text: 'Import rückgängig gemacht.' })); location.reload();
      });
      btns.append(u, ' ');
    }
    const x = el('button', '', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Meldung schließen'); x.addEventListener('click', () => { toastEl.remove(); toastEl = null; });
    btns.append(x); toastEl.append(btns);
    nav.after(toastEl);
  }

  const note = sessionStorage.getItem(NOTE);
  if (note) { sessionStorage.removeItem(NOTE); try { const m = JSON.parse(note); toast(m.text, 'good', m.undo); } catch {} }

  if (!hasData(load()) && !note) {
    const leer = el('div', 'dleer');
    leer.innerHTML = '<b>Noch keine Daten in diesem Browser.</b><br>Klick oben auf „Datei laden“ oder zieh deine letzte Sicherung (JSON) hier auf die Seite.';
    (toastEl || nav).after(leer);
  }

  // Datei auf die Seite ziehen
  const drop = el('div', 'ddrop'); drop.append(el('div', '', 'Datei hier loslassen zum Laden')); document.body.append(drop);
  let depth = 0;
  const isFile = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragenter', (e) => { if (!isFile(e)) return; e.preventDefault(); depth++; document.body.classList.add('dragging'); });
  window.addEventListener('dragover', (e) => { if (isFile(e)) e.preventDefault(); });
  window.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging'); } });
  window.addEventListener('drop', (e) => {
    if (!isFile(e)) return; e.preventDefault(); depth = 0; document.body.classList.remove('dragging');
    const f = e.dataTransfer.files[0]; if (f) importFile(f);
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === SAVED) renderStatus(); });
})();
