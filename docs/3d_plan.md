# 3D-Umstellung – Machbarkeit und Plan (Stand 28.11.)

## Ausgangslage
- Engine: eigene Canvas-2D-Engine (schräge Top-Down-Sicht, Sprites per Code gezeichnet). Spiellogik, Kollision, NPCs, Missionen, Minispiele sind 2D-Koordinaten (x,y).
- three.js/Babylon sind hier NICHT vorhanden und es gibt kein Netz/Install → ein 3D-Renderer müsste in reinem WebGL selbst geschrieben werden (Shader, Matrizen, Meshes, Schatten).

## Ehrliche Einschätzung
Vollständige Umwandlung (alle Gebäude/Innenräume/Figuren/Fahrzeuge als echte 3D-Modelle, GTA-5-Optik, Reflexionen, Animationen, Zwischensequenzen, alle Minispiele in 3D) ist mit dieser Technik KEIN Ein-Schritt-Job, sondern mehrere Etappen. Hohe Qualität („GTA 5“) ist im Browser ohne Asset-Bibliothek nicht erreichbar; realistisch ist ein stilisiertes Low-Poly-3D.

## Architektur-Idee (Spiel bleibt dasselbe, nur Darstellung wird 3D)
Render-only 3D-Schicht: liest den bestehenden Spielzustand (Position/Richtung von Spieler, NPCs, Fahrzeugen, Kartendaten) und zeichnet ihn per WebGL. Logik/Story/Missionen/Dialoge bleiben unverändert.
1. **Etappe 1 (Prototyp, optionaler „3D-Modus“-Schalter):** WebGL-Kontext, Boden/Straßen (aus Kartendaten), Gebäude als extrudierte Körper mit Dächern, Bäume, Figuren/Autos als Low-Poly-Modelle, Third-Person-Kamera hinter dem Spieler, Maus/rechter Stick dreht die Kamera, WASD relativ zur Kamera.
2. **Etappe 2:** Fahrzeuge fahren in 3D (Kamera hinter dem Auto), Laufanimationen (Beine/Arme), Tag/Nacht-Licht, einfache Schatten, Nebel/Regen.
3. **Etappe 3:** Innenräume als 3D-Räume (aus Interior-Grundrissen), betretbare Gebäude, Türen.
4. **Etappe 4:** Filmszenen (Kamerafahrten) in 3D, Minispiele (Kampf/Verfolgung) mit 3D-Ansicht, Feinschliff/Performance (Instancing, Culling).
Fallback (Punkt 6 der Anforderung) besteht bereits: schräge Top-Down-Kamera mit Schatten und Tiefenwirkung.


## Fortschritt (28.11.)
- **Etappe 1 FERTIG** (`js/game/render3d.js`, `SIL.r3d`): optionaler 3D-Modus (Standard an, wenn WebGL da ist; Taste **V** oder Pause → „3D-Modus“; Option `r3d`; URL `?r3d=0/1`; Tests/dev starten in 2D).
  - Boden = vorhandene 2D-Karte, in 1024px-Kacheln (je 512 Einheiten) per `scene.groundOnly` gebacken und als Textur gelegt.
  - Gebäude (Fassade, Fenster, Tür, Giebel-/Flach-/Kirchendach, Schornstein), Bäume (Fichte/Lärche/Laub), Laternen/Bänke/Haltestellen/Brunnen/Tore, Berg-Kulisse, Blob-Schatten, Nebel nach Tageszeit/Wetter, nachts leuchtende Fenster/Laternen/Scheinwerfer.
  - Figuren (Low-Poly mit Geh-/Lauf-Animation, Haare/Mütze, Blickrichtung) und Fahrzeuge (Auto, Bus, Lkw, Polizei mit Blaulicht, Bremslicht).
  - Kamera: Third-Person hinter Figur/Auto; Maus (Klick fängt Maus, Ziehen geht auch), Mausrad = Abstand, rechter Stick, Touch-Ziehen; Kamera-Kollision mit Häusern; beim Fahren folgt sie dem Auto; WASD/Stick **kamerarelativ** (`rotateAxis`).
  - Filmszenen laufen in 3D (Kamera aus `G.cam`, Orbit je Schritt); Sprechblasen, Ziel-Pin und Regen/Schnee als 2D-Overlay.
  - Innenräume, Titel und Minispiele bleiben 2D (automatischer Wechsel).
- Test: `node tests/r3d_test.js` (SwiftShader-WebGL; 10 Prüfungen).
- **Offen:** Etappe 3 (Innenräume 3D), Etappe 4 (Minispiele 3D, Instancing/Culling, echte Schatten), Figuren-Feinschliff (Gesichter, Kleidung), echte Geräte-Performance messen (Emulation ≈ 10 fps nur wegen Software-Rendering).

## Fortschritt (28.11., später)
- **Etappe 3 FERTIG:** Innenräume in 3D. **Etappe 4 teilweise:** Gefecht + Verfolgung in 3D, Grafikmodus „Hoch“ (rund, Schatten-Map, Gesichter), Einstellungsmenü Ansicht/Grafik, cast-Choreografie. **Offen:** übrige Minispiele in 3D, Instancing/Culling, Performance auf echten Geräten.
