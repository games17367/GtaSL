# Story – „Sillia – Schatten im Tal“
(Vorlage vom Nutzer; im Spiel wird der Ort stilisiert „Sillian“ geschrieben. Ersetzt die alte Gruber/USB-Geschichte.)

Hauptfigur Franz Egger (Mechaniker, Schulden), Familie: Maria, Simon, Nadine, David. Spielbar anfangs nur Franz; Simon (Ende K1), Maria (K2-3), Nadine (K2-5), David (K3-2) werden freigeschaltet.

## Prolog „Kalter Motor, heiße Schulden“
Sägewerk-Szene → Kampf-Minispiel (sawmill) → Verfolgung im Regen mit Polizei → Heimkehr 04:40, Lüge an Maria (`luegen+1`). Flag `prolog_done`.

## Kapitel 1 (Franz)
- k1_1 Schrauben und Schweigen (Werkstatt Toni, +2500 €)
- k1_2 Zahltag im Hinterhof (Rico, leise/laut, Gruber-Schicksal, Modellauto, Wahrheit/Lüge daheim)
- k1_3 Kein Platz für Helden (Zufallsauslöser nach k1_2: Plattform-Kampf, Verfolgung)
- k1_4 Nachtschicht auf der Talstraße (Konvoi-Verfolgung, Simon-Fahrrad, Franz) → Simon spielbar, Lienz offen

## Kapitel 2
k2_1 Lichter von Lienz (Simon) · k2_2 Familienrat unter Beschuss (Hausverteidigung) · k2_3 Schwarze Zahlen (Maria: Café, Nachtbüro schleichen+hacken, Presse/Bestechung, Tiefgarage) · k2_4 Falsche Freunde (Zufall in Lienz) · k2_5 Tote Winkel (Nadine hackt)

## Kapitel 3
k3_1 Spuren im Regen · k3_2 Der kleinste Zeuge (David) · k3_3 Sturm zwischen Sillia und Lienz (Finale mit Veröffentlichen / Deal / Rache)

## Statistik (flags.stat) und Enden
Schlüssel: gewalt, gier, ehrlich, luegen, schutz, kroll, kills. `T.endingId()`:
- **Asche:** flags.rache, oder gewalt≥5 und (gier≥2 oder Vertrauen<30)
- **Morgen:** ehrlich≥5, luegen≤3, schutz≥3, gier≤1, publish_nadine, publish_maria, kein kroll_deal
- **Preis:** alles andere
Nach dem Ende: Textkarten, Info-Fenster, danach Freies Spiel.

## Nebenmissionen (8, Handy-App „Aufträge“ ab k1_1_done; `story_side.js`)
Franz: Schrott zu Gold, Alte Rechnungen · Simon: Nachtkurier, König der Passstraße · Maria: Saubere Bücher, Gefallen unter Freunden · Nadine: Geister im Netz · alle: Ein freier Nachmittag.

## Zufallsereignisse (6, Cooldown 240–420 s)
Polizeikontrolle, Überfall auf einen Transporter, Notruf Davids Schule, Informant im Tunnel, Nachtrennen in Lienz, Brennender Holzlaster.

## Ehrlich: improvisiert / verkürzt
- Rico-Dialog in k1_2 (nach seiner ersten Zeile) frei ergänzt; Dialoge von Hauptmission 3 und 4 in K1 nur sinngemäß.
- Kapitel 2 und 3 sind verdichtet (Szenen zusammengefasst).
- Action = getrennte Arcade-Minispiele (Kampf/Verfolgung/Hacken), keine freie Open-World-Fahrt in Missionen; Figurenwechsel mitten in der Mission = aufeinanderfolgende Minispiel-Abschnitte mit „WECHSEL: …“-Karte.
- Lienz-Handlungsorte sind nicht betretbare Punkte; Freizeitteile bleiben textbasiert.
