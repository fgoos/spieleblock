// Spielernamen, gemeinsam für alle Spiele mit Aufstellung (Würfelblock, Zähler).
// Rein, ohne Svelte/DOM.

export const MAX_SPIELER = 8
export const MAX_NAME = 20

export const standardName = (index: number) => `Spieler ${index + 1}`

/** Leere Namen werden zu „Spieler n", Leerzeichen zusammengefasst, zu lange Namen gekürzt. */
export function bereinigeName(name: string, index: number): string {
  const kurz = Array.from(name.trim().replace(/\s+/g, ' ')).slice(0, MAX_NAME).join('').trim()
  return kurz || standardName(index)
}
