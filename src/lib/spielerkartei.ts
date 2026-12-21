// Spielerkartei: bekannte Spieler mit Farbe und Symbol, damit derselbe Mensch immer gleich heißt
// („Anna", nicht mal „anna") und in der Aufstellung mit einem Tipp dabei ist. Wer mit einem neuen
// Namen eine Partie startet, kommt automatisch hinein. Rein, ohne Svelte/DOM; getestet in
// spielerkartei.test.ts.
import { bereinigeName } from './spieler'

/** Spielerfarben; weiße Schrift darauf ≥ 4,5 : 1 (Test). Schlüssel nie umbenennen (gespeichert). */
export const SPIELERFARBEN = {
  rot: '#c62828',
  orange: '#b4530a',
  gruen: '#2e7d32',
  tuerkis: '#00796b',
  blau: '#1565c0',
  indigo: '#3949ab',
  violett: '#6a1b9a',
  pink: '#ad1457',
} as const
export type Spielerfarbe = keyof typeof SPIELERFARBEN
export const FARBNAMEN: Record<Spielerfarbe, string> = {
  rot: 'Rot',
  orange: 'Orange',
  gruen: 'Grün',
  tuerkis: 'Türkis',
  blau: 'Blau',
  indigo: 'Indigo',
  violett: 'Violett',
  pink: 'Pink',
}
const FARBEN = Object.keys(SPIELERFARBEN) as Spielerfarbe[]

/** Wählbare Symbole; ohne Symbol zeigt der Kreis den Anfangsbuchstaben. */
export const SYMBOLE = ['🎲', '⭐', '🍀', '🔥', '🌈', '🚀', '🐱', '🐶', '🦊', '🐼', '🦉', '🐸', '🐢', '🦄', '🌻', '🍕'] as const

/** Mehr Spieler nimmt die Kartei nicht auf. */
export const MAX_KARTEI = 100

export type Karteispieler = {
  readonly id: string
  readonly name: string
  readonly farbe: Spielerfarbe
  /** `null` = Anfangsbuchstabe */
  readonly symbol: string | null
  /** Zeitpunkt der letzten Partie (ms), für die Reihenfolge in der Aufstellung */
  readonly zuletzt: number
}

export type Kartei = readonly Karteispieler[]

/** Gleicher Name trotz anderer Groß-/Kleinschreibung oder Leerzeichen? */
export const gleicherName = (a: string, b: string) =>
  a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de')

export const finde = (k: Kartei, name: string) => k.find((s) => gleicherName(s.name, name))

/** Erste Farbe, die noch niemand hat; sind alle vergeben, reihum. */
function naechsteFarbe(k: Kartei): Spielerfarbe {
  return FARBEN.find((f) => !k.some((s) => s.farbe === f)) ?? FARBEN[k.length % FARBEN.length]
}

/** Platzhalternamen („Spieler 3") kommen nicht in die Kartei. */
const istPlatzhalter = (name: string) => /^Spieler \d+$/.test(name)

/**
 * Nach dem Start einer Partie: neue Namen aufnehmen, bekannte als „zuletzt gespielt" markieren.
 * Die Namen sind schon bereinigt (lib/spieler.ts).
 */
export function ergaenze(k: Kartei, namen: readonly string[], jetzt: number, neueId: () => string): Kartei {
  let neu = [...k]
  for (const name of namen) {
    if (istPlatzhalter(name)) continue
    const bekannt = finde(neu, name)
    if (bekannt) {
      neu = neu.map((s) => (s === bekannt ? { ...s, zuletzt: jetzt } : s))
    } else if (neu.length < MAX_KARTEI) {
      neu.push({ id: neueId(), name, farbe: naechsteFarbe(neu), symbol: null, zuletzt: jetzt })
    }
  }
  return neu
}

/** Neuer Spieler von Hand (in der Verwaltung). Wirft bei leerem oder doppeltem Namen. */
export function fuegeHinzu(k: Kartei, name: string, jetzt: number, neueId: () => string): Kartei {
  const sauber = pruefeName(k, name, null)
  if (k.length >= MAX_KARTEI) throw new Error(`Mehr als ${MAX_KARTEI} Spieler gehen nicht`)
  return [...k, { id: neueId(), name: sauber, farbe: naechsteFarbe(k), symbol: null, zuletzt: jetzt }]
}

/** Prüft einen Namen für die Kartei; gibt ihn bereinigt zurück oder wirft mit verständlicher Meldung. */
export function pruefeName(k: Kartei, name: string, eigeneId: string | null): string {
  if (name.trim() === '') throw new Error('Bitte einen Namen eingeben.')
  const sauber = bereinigeName(name, 0)
  if (k.some((s) => s.id !== eigeneId && gleicherName(s.name, sauber))) throw new Error(`„${sauber}" gibt es schon.`)
  return sauber
}

/** Name, Farbe oder Symbol ändern. Wirft bei leerem oder doppeltem Namen. */
export function aendere(
  k: Kartei,
  id: string,
  aenderung: { name?: string; farbe?: Spielerfarbe; symbol?: string | null },
): Kartei {
  const alt = k.find((s) => s.id === id)
  if (!alt) throw new Error('Diesen Spieler gibt es nicht')
  const name = aenderung.name === undefined ? alt.name : pruefeName(k, aenderung.name, id)
  const farbe = aenderung.farbe ?? alt.farbe
  const symbol = aenderung.symbol === undefined ? alt.symbol : aenderung.symbol
  if (!FARBEN.includes(farbe)) throw new Error('Unbekannte Farbe')
  if (symbol !== null && !(SYMBOLE as readonly string[]).includes(symbol)) throw new Error('Unbekanntes Symbol')
  return k.map((s) => (s.id === id ? { ...s, name, farbe, symbol } : s))
}

export const entferne = (k: Kartei, id: string): Kartei => k.filter((s) => s.id !== id)

/** Zuletzt gespielte zuerst (für die Knöpfe in der Aufstellung). */
export const nachZuletzt = (k: Kartei): Kartei => [...k].sort((a, b) => b.zuletzt - a.zuletzt)

/** Anfangsbuchstabe für den Kreis (erstes Zeichen, auch bei Emoji/Umlaut korrekt). */
export const initiale = (name: string) => (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase('de')

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export const zuSpeicher = (k: Kartei) => ({ version: FORMAT_VERSION, spieler: k })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Prüft gespeicherte Rohdaten; unbrauchbare Einträge fallen weg, fremde Versionen ganz. */
export function ausSpeicher(roh: unknown): Kartei | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION || !Array.isArray(roh.spieler)) return null
  const gut: Karteispieler[] = []
  for (const s of roh.spieler.slice(0, MAX_KARTEI)) {
    if (!istObjekt(s) || typeof s.id !== 'string' || s.id === '' || typeof s.name !== 'string' || s.name.trim() === '') continue
    if (!FARBEN.includes(s.farbe as Spielerfarbe)) continue
    const symbol = (SYMBOLE as readonly unknown[]).includes(s.symbol) ? (s.symbol as string) : null
    const zuletzt = typeof s.zuletzt === 'number' && Number.isFinite(s.zuletzt) ? s.zuletzt : 0
    if (gut.some((g) => g.id === s.id || gleicherName(g.name, s.name as string))) continue
    gut.push({ id: s.id, name: s.name, farbe: s.farbe as Spielerfarbe, symbol, zuletzt })
  }
  return gut
}
