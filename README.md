# DeFi P/L-Tracker

Eigenständiger P/L-Tracker für DeFi-Konten (Wallets und DEX-Konten wie Hyperliquid, Lighter, Robinhood Lighter, Extended). Eine einzelne HTML-Datei ohne Server und ohne externe Abhängigkeiten.

- **Keine manuelle Eingabe**: Konten, Stände, Buchungen, Bestände und Bots kommen per Datei (Stichtag-Datei/Sicherung über „Datei laden“) oder per automatischem Abruf (Hyperliquid, Lighter, Robinhood Lighter). Kleine Korrekturen und Löschen gehen in den Tabellen.
- **Konten** nach Wallet gruppiert
- **Stände**: Kontowert je Konto und Datum (Perp-Saldo inkl. uPnL plus Spot, Main- und Subkonten zusammen), optional mit uPnL, Fees und Funding
- **Buchungen**:
  - Einzahlung/Auszahlung von außen
  - Altbestand eingebracht (zählt als Kapital)
  - Umbuchung zwischen eigenen Konten (für den Gesamt-P/L neutral)
- **Berechnung**:
  - P/L gesamt = Summe der letzten Stände − netto eingebrachtes Kapital
  - P/L je Konto = Stand − netto zugeflossen
  - P/L in EUR über die EUR-Beträge der Einzahlungen und einen aktuellen Kurs
  - **Buch vs. realisiert**: Buch = Perp-uPnL + (Spot-Wert − Einstand) der gehaltenen Positionen; als Spot fortgeführte Bot-Positionen zählen gegen den ursprünglichen Bot-Einstand. Realisiert = P/L − Buch.
- **Freies Kapital prüfen** (Bestände-Seite): zeigt je Konto Kontowert und freien Betrag (Hyperliquid inkl. Spot-USDC und Vaults, Lighter, Robinhood Lighter, Nado, Jupiter Perps, USDC in Wallets auf Ethereum/Arbitrum/Base/Solana). Nur Anzeige, ändert keine Daten. Extended fehlt (die API erlaubt keine Browser-Abfragen).
- **Copy Trader** (`copy-trader.html`): Beobachtungstest für Copy-Trader von Hyperliquid (Auswahl gegen zufällige Kontrollgruppe, 4 Wochen). Rendite aus dem öffentlichen Kontoverlauf, zählt nicht zum eigenen P/L.
- **Speicherung**: nur lokal im Browser (localStorage). Nichts wird an einen Server gesendet.
- **Daten-Leiste** (oben auf jeder Seite, `daten.js`): Navigation P/L · Bestände · Bots · Copy Trader, dazu
  - **Datei laden** – erkennt selbst, ob es eine Stichtag-Datei (wird ergänzt) oder eine komplette Sicherung (ersetzt alles, mit Rückfrage) ist; Datei kann auch einfach auf die Seite gezogen werden. Nach jedem Import: **Rückgängig**.
  - **Sicherung speichern** – alles als JSON; Hinweis, wann zuletzt gesichert wurde.
  - Verlauf als CSV auf der P/L-Seite. Sicherungen aus Version 1 lassen sich laden.

Lokal öffnen: `index.html` im Browser öffnen. Online: über GitHub Pages.
