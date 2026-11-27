# Rabby & Phantom P/L

Eigenständiger P/L-Tracker für zwei DeFi-Wallets (Rabby, Phantom), als einzelne HTML-Datei ohne Server und ohne externe Abhängigkeiten.

- Erfassen: Portfoliowert je Wallet und Datum, Ein- und Auszahlungen
- Berechnung: P/L = Portfoliowert − (Einzahlungen − Auszahlungen bis zum Datum des Stands)
- Speicherung: nur lokal im Browser (localStorage). Nichts wird an einen Server gesendet.
- Sicherung: Export/Import als JSON, Verlauf als CSV

Lokal öffnen: `index.html` im Browser öffnen. Online: über GitHub Pages.
