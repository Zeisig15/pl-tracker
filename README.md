# DeFi P/L-Tracker

Eigenständiger P/L-Tracker für DeFi-Konten (Wallets und DEX-Konten wie Hyperliquid, Lighter, Robinhood Lighter, Extended). Eine einzelne HTML-Datei ohne Server und ohne externe Abhängigkeiten.

- **Konten** nach Wallet gruppiert, frei anlegbar und entfernbar
- **Stände**: Kontowert je Konto und Datum (Perp-Saldo inkl. uPnL plus Spot, Main- und Subkonten zusammen), optional mit uPnL, Fees und Funding
- **Buchungen**:
  - Einzahlung/Auszahlung von außen
  - Altbestand eingebracht (zählt als Kapital)
  - Umbuchung zwischen eigenen Konten (für den Gesamt-P/L neutral)
- **Berechnung**:
  - P/L gesamt = Summe der letzten Stände − netto eingebrachtes Kapital
  - P/L je Konto = Stand − netto zugeflossen
  - P/L in EUR über die EUR-Beträge der Einzahlungen und einen aktuellen Kurs
- **Speicherung**: nur lokal im Browser (localStorage). Nichts wird an einen Server gesendet.
- **Sicherung**: Export/Import als JSON, Verlauf als CSV. Sicherungen aus Version 1 lassen sich importieren.

Lokal öffnen: `index.html` im Browser öffnen. Online: über GitHub Pages.
