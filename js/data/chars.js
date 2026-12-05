/* Die fünf Familienmitglieder: Aussehen, Fähigkeiten, Freischaltung */
(function () {
  'use strict';
  const SIL = window.SIL;
  SIL.data.chars = {
    franz: {
      id: 'franz', name: 'Franz', fullName: 'Franz Egger', age: 48, scale: 1, speed: 96, money: 1000, order: 0,
      role: 'Mechaniker und Fluchtfahrer – stur, loyal, kaputter Rücken, alte Schulden',
      look: { skin: '#e3b090', hair: '#5e4e40', style: 'short', top: '#3f5f7a', pants: '#2f3640', shoes: '#1d1d1d', beard: 'rgba(110,95,85,.5)' },
      abilities: ['Autofahren (schwerer Kombi, Tuning in der Werkstatt)', 'Gefechte und Verfolgungsjagden', 'Durchatmen (R) senkt Stress'],
      unlock: null
    },
    maria: {
      id: 'maria', name: 'Maria', fullName: 'Maria Egger', age: 46, scale: 0.96, speed: 94, money: 1000, order: 1,
      role: 'Buchhalterin – kühl unter Druck, strategisch, hält die Familie zusammen',
      look: { skin: '#e8b896', hair: '#7a5330', style: 'bun', top: '#a8403a', pants: '#3a3f55', shoes: '#3a2a22' },
      abilities: ['Überzeugen und Einschüchtern (Dialoge)', 'Bilanzen, Kontakte, Café-Aufträge', 'Autofahren'],
      unlock: { flag: 'act1_done', hint: 'Wird in Kapitel 2 („Schwarze Zahlen“) freigeschaltet.' }
    },
    simon: {
      id: 'simon', name: 'Simon', fullName: 'Simon Egger', age: 16, scale: 1, speed: 104, money: 1000, order: 2,
      role: 'Impulsiver Draufgänger und Motorradfahrer – sucht Anerkennung',
      look: { skin: '#e8b896', hair: '#2b2118', style: 'short', top: '#3c6e47', pants: '#2d3b55', shoes: '#eee', cap: '#222' },
      abilities: ['Cross-Motorrad', 'Kurierfahrten und Rennen', 'Parkour in Lienz'],
      unlock: { flag: 'act2_simon', hint: 'Wird am Ende von Kapitel 1 („Nachtschicht auf der Talstraße“) freigeschaltet.' }
    },
    nadine: {
      id: 'nadine', name: 'Nadine', fullName: 'Nadine Egger', age: 13, scale: 0.88, speed: 98, money: 1000, order: 3,
      role: 'Scharfzüngig, technikaffin – durchschaut die Lügen der Erwachsenen',
      look: { skin: '#eebf9d', hair: '#8a5a2a', style: 'pony', top: '#7a4fa0', pants: '#334a6a', shoes: '#fff' },
      abilities: ['Kamera- und Funk-Hacking', 'Aufdecken von Verstecken', 'Beobachtung'],
      unlock: { flag: 'act2_nadine', hint: 'Wird am Ende von Kapitel 2 („Tote Winkel“) freigeschaltet.' }
    },
    david: {
      id: 'david', name: 'David', fullName: 'David Egger', age: 7, scale: 0.72, speed: 88, money: 1000, order: 4,
      role: 'Unschuldig und aufmerksam – der emotionale Anker der Familie',
      look: { skin: '#f0c7a6', hair: '#c89a5a', style: 'short', top: '#e8b800', pants: '#3a5a8a', shoes: '#c0392b', cap: '#c0392b' },
      abilities: ['Kinderperspektive', 'Verstecken und Schleichen', 'Versteckte Gegenstände finden'],
      unlock: { flag: 'act2_david', hint: 'Spielbar in Kapitel 3 („Der kleinste Zeuge“).' }
    }
  };
  SIL.data.charOrder = ['franz', 'maria', 'simon', 'nadine', 'david'];
})();
