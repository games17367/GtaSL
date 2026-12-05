# Sillian: Die weiße Linie

2D-Top-Down-Lebenssimulation und Krimi im (stilisiert nachgebauten) Sillian, Osttirol. Reines Browserspiel ohne Abhängigkeiten.

## Starten
- Lokal: `index.html` im Browser öffnen (Chrome/Firefox/Edge). Oder `python3 -m http.server` im Ordner und `http://localhost:8000` öffnen.
- GitHub Pages: Inhalt dieses Ordners in ein Repository legen → Settings → Pages → Branch `main`, Ordner `/ (root)`.

## Steuerung
WASD/Pfeile, Shift = rennen, E/Leertaste = interagieren, R = durchatmen, Tab = Figur wechseln, P = Handy, I = Inventar, M = Karte/GPS, Esc = Pause, F5 = Schnellspeichern. Im Auto: Leertaste = Handbremse.

## Stand
Akt 1 der Geschichte mit Franz ist komplett spielbar (ca. 1–2 Stunden); Maria wird danach freigeschaltet. Simon, Nadine, David, Akt 2–4 und die Enden sind noch nicht umgesetzt (siehe docs/story.md und DEVELOPMENT_STATUS.md). Die Karte ist eine stilisierte Annäherung, keine exakten Geodaten.

## Tests
`node tests/play_test.js` (benötigt Playwright + Chrome).
