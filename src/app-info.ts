// Zentrale App-Angaben – die einzige Stelle für Name und Farben.
// Name „Spieleblock" (neutral), festgelegt 2026-12-21 (vorher „Punktum", dann „Punktsieg"). Umbenennen: siehe CLAUDE.md.
export const APP = {
  name: 'Spieleblock',
  kurzname: 'Spieleblock',
  beschreibung: 'Digitaler Spielblock für Würfelspiele mit echten Würfeln',
  // Präfix für alles, was lokal gespeichert wird (gemeinsamer Origin fgoos.github.io).
  speicherPraefix: 'spieleblock:',
  farben: {
    thema: '#f2f2f7', // Statusleiste/Browser-UI (= --papier hell)
    hintergrund: '#f2f2f7', // Startbildschirm beim Öffnen
    icon: '#2b5797', // Hintergrund der App-Icons (= Hauptfarbe Blau, hell)
  },
} as const
