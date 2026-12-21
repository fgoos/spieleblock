// Rundenliste: Punkte je Runde und Spieler für jedes Spiel ohne eigenen Block (Rommé, Skyjo …).
// Eine Zeile je Runde, eine Spalte je Spieler; leere Felder zählen 0. Wer gewinnt (meiste oder
// wenigste Punkte), bestimmt nur die Plätze. Rein, ohne Svelte/DOM; getestet in regeln.test.ts.
import { rangliste } from '../../lib/rangliste'
import { bereinigeName, MAX_SPIELER } from '../../lib/spieler'

/** Größter Betrag eines Eintrags (auch beim Laden geprüft). */
export const MAX_BETRAG = 99_999
/** Mehr Runden nimmt die Liste nicht auf (Schutz vor Endlos-Listen und kaputten Daten). */
export const MAX_RUNDEN = 200

/** Punkte einer Runde je Spieler; `null` = noch nicht eingetragen. */
export type Runde = readonly (number | null)[]

export type Liste = {
  /** Anzeigenamen in der Reihenfolge am Tisch. */
  readonly spieler: readonly string[]
  readonly runden: readonly Runde[]
}

const leereRunde = (spielerzahl: number): Runde => Array(spielerzahl).fill(null)

/** Neue Liste, gleich mit der ersten (leeren) Runde. */
export function neueListe(namen: readonly string[]): Liste {
  if (namen.length < 1 || namen.length > MAX_SPIELER) {
    throw new Error(`Eine Liste braucht 1 bis ${MAX_SPIELER} Spieler, nicht ${namen.length}`)
  }
  return { spieler: namen.map(bereinigeName), runden: [leereRunde(namen.length)] }
}

export function neueRunde(l: Liste): Liste {
  if (l.runden.length >= MAX_RUNDEN) throw new Error(`Mehr als ${MAX_RUNDEN} Runden gehen nicht`)
  return { ...l, runden: [...l.runden, leereRunde(l.spieler.length)] }
}

const istGueltig = (wert: number) => Number.isInteger(wert) && Math.abs(wert) <= MAX_BETRAG

/** Trägt ein, ändert oder leert (`null`) ein Feld. */
export function setze(l: Liste, runde: number, spieler: number, wert: number | null): Liste {
  if (!l.runden[runde] || spieler < 0 || spieler >= l.spieler.length) throw new Error('Dieses Feld gibt es nicht')
  if (wert !== null && !istGueltig(wert)) throw new Error(`${wert} ist kein gültiger Eintrag`)
  return {
    ...l,
    runden: l.runden.map((r, i) => (i === runde ? r.map((w, s) => (s === spieler ? wert : w)) : r)),
  }
}

/** Löscht eine ganze Runde; die letzte verbleibende wird nur geleert. */
export function loescheRunde(l: Liste, runde: number): Liste {
  if (!l.runden[runde]) throw new Error('Diese Runde gibt es nicht')
  if (l.runden.length === 1) return { ...l, runden: [leereRunde(l.spieler.length)] }
  return { ...l, runden: l.runden.filter((_, i) => i !== runde) }
}

/** Summe je Spieler; leere Felder zählen 0. */
export function summen(l: Liste): number[] {
  return l.spieler.map((_, s) => l.runden.reduce((summe, r) => summe + (r[s] ?? 0), 0))
}

/** Platz je Spieler; Gleichstand teilt sich den Platz. `wenigerGewinnt`: kleinste Summe vorn. */
export function plaetze(l: Liste, wenigerGewinnt: boolean): number[] {
  const s = summen(l)
  const liste = rangliste(s.map((summe, spieler) => ({ spieler, punkte: wenigerGewinnt ? -summe : summe })))
  return s.map((_, spieler) => liste.find((e) => e.spieler === spieler)!.platz)
}

/** Der nächste Spieler nach `spieler`, dessen Feld in dieser Runde noch leer ist (oder `null`). */
export function naechstesLeeres(l: Liste, runde: number, spieler: number): number | null {
  const r = l.runden[runde]
  if (!r) return null
  for (let s = spieler + 1; s < r.length; s++) if (r[s] === null) return s
  return null
}

const istLeer = (l: Liste) => l.runden.every((r) => r.every((w) => w === null))

/** Für „Weiterspielen" im Startmenü; `null`, solange nichts eingetragen ist. */
export function kurzstatus(l: Liste, wenigerGewinnt: boolean): string | null {
  if (istLeer(l)) return null
  const runde = `Runde ${l.runden.length}`
  if (l.spieler.length === 1) return `${runde} · ${summen(l)[0]} Punkte`
  const p = plaetze(l, wenigerGewinnt)
  const vorn = l.spieler.filter((_, i) => p[i] === 1)
  return vorn.length === 1 ? `${runde} · ${vorn[0]} vorn` : `${runde} · Gleichstand vorn`
}

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export type DatenL = {
  /** Laufende Liste; `null` = keine (Aufstellung wird gezeigt). */
  readonly liste: Liste | null
  /** Zuletzt eingegebene Namen, als Vorschlag für die nächste Liste. */
  readonly letzteNamen: readonly string[]
  /** true = wer die wenigsten Punkte hat, liegt vorn (z. B. Skyjo). */
  readonly wenigerGewinnt: boolean
}

export const LEER_L: DatenL = { liste: null, letzteNamen: [], wenigerGewinnt: false }

export const zuSpeicher = (daten: DatenL) => ({ version: FORMAT_VERSION, ...daten })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const istText = (x: unknown): x is string => typeof x === 'string'

/** Prüft gespeicherte Rohdaten. `null` = unbrauchbar (fremde Version, beschädigt). */
export function ausSpeicher(roh: unknown): DatenL | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION) return null

  let liste: Liste | null = null
  if (roh.liste !== null) {
    const l = roh.liste
    if (!istObjekt(l) || !Array.isArray(l.spieler) || !Array.isArray(l.runden)) return null
    const { spieler, runden } = l
    if (spieler.length < 1 || spieler.length > MAX_SPIELER) return null
    if (!spieler.every((name) => istText(name) && name.trim() !== '')) return null
    if (runden.length < 1 || runden.length > MAX_RUNDEN) return null
    const istRunde = (r: unknown) =>
      Array.isArray(r) && r.length === spieler.length && r.every((w) => w === null || (typeof w === 'number' && istGueltig(w)))
    if (!runden.every(istRunde)) return null
    liste = { spieler: spieler as string[], runden: runden as Runde[] }
  }

  const namen = roh.letzteNamen
  const letzteNamen =
    Array.isArray(namen) && namen.length <= MAX_SPIELER && namen.every(istText) ? (namen as string[]) : []
  return { liste, letzteNamen, wenigerGewinnt: roh.wenigerGewinnt === true }
}
