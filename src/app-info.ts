// Zentrale App-Angaben – die einzige Stelle für Name und Farben.
// Name „Punktsieg" (Sieg nach Punkten), festgelegt 2026-12-21 (vorher „Punktum"). Umbenennen: siehe CLAUDE.md.
export const APP = {
  name: 'Punktsieg',
  kurzname: 'Punktsieg',
  beschreibung: 'Digitaler Spielblock für Würfelspiele mit echten Würfeln',
  // Präfix für alles, was lokal gespeichert wird (gemeinsamer Origin fgoos.github.io).
  speicherPraefix: 'punktsieg:',
  farben: {
    thema: '#f7f3ea', // Statusleiste/Browser-UI
    hintergrund: '#f7f3ea', // Startbildschirm beim Öffnen
    icon: '#2f5d50', // Hintergrund der App-Icons
  },
} as const
