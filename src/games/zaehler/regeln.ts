// Einfacher Zähler: Punkte je Spieler per Plus und Minus, für jedes Spiel ohne eigenen Block.
// Gespeichert wird nur der Verlauf (wer, wie viel); die Punkte entstehen durch Zusammenzählen,
// „Rückgängig" nimmt den letzten Schritt weg. Rein, ohne Svelte/DOM; getestet in regeln.test.ts.
import { rangliste } from '../../lib/rangliste'
import { bereinigeName, MAX_SPIELER } from '../../lib/spieler'

/** Wählbare Schrittweiten (Plus/Minus zählt jeweils so viel). */
export const SCHRITTE = [1, 5, 10, 50, 100] as const
export const STANDARD_SCHRITT = 1
/** Größter Betrag eines Schritts, der beim Laden noch als gültig gilt. */
const MAX_BETRAG = 1000

export type Schritt = { readonly spieler: number; readonly wert: number }

export type Zaehlung = {
  /** Anzeigenamen in der Reihenfolge am Tisch. */
  readonly spieler: readonly string[]
  readonly verlauf: readonly Schritt[]
}

export function neueZaehlung(namen: readonly string[]): Zaehlung {
  if (namen.length < 1 || namen.length > MAX_SPIELER) {
    throw new Error(`Gezählt wird für 1 bis ${MAX_SPIELER} Spieler, nicht ${namen.length}`)
  }
  return { spieler: namen.map(bereinigeName), verlauf: [] }
}

/** Zählt für einen Spieler `wert` dazu (negativ = abziehen). */
export function zaehle(z: Zaehlung, spieler: number, wert: number): Zaehlung {
  if (!Number.isInteger(spieler) || spieler < 0 || spieler >= z.spieler.length) {
    throw new Error(`Spieler ${spieler} gibt es nicht`)
  }
  if (!Number.isInteger(wert) || wert === 0 || Math.abs(wert) > MAX_BETRAG) {
    throw new Error(`${wert} ist kein gültiger Schritt`)
  }
  return { ...z, verlauf: [...z.verlauf, { spieler, wert }] }
}

export const rueckgaengig = (z: Zaehlung): Zaehlung => ({ ...z, verlauf: z.verlauf.slice(0, -1) })

/** Punkte je Spieler, in der Reihenfolge am Tisch. */
export function punkte(z: Zaehlung): number[] {
  const summe = z.spieler.map(() => 0)
  for (const s of z.verlauf) summe[s.spieler] += s.wert
  return summe
}

/** Platz je Spieler; Gleichstand teilt sich den Platz. */
export function plaetze(z: Zaehlung): number[] {
  const p = punkte(z)
  const liste = rangliste(p.map((pk, spieler) => ({ spieler, punkte: pk })))
  return p.map((_, spieler) => liste.find((e) => e.spieler === spieler)!.platz)
}

/** Der letzte Schritt in Worten, z. B. „Anna +5" (für „Rückgängig"). */
export function beschreibe(z: Zaehlung, s: Schritt): string {
  return `${z.spieler[s.spieler]} ${s.wert > 0 ? '+' : '−'}${Math.abs(s.wert)}`
}

/** Für „Weiterspielen" im Startmenü; `null`, solange niemand gezählt hat. */
export function kurzstatus(z: Zaehlung): string | null {
  if (z.verlauf.length === 0) return null
  const p = punkte(z)
  if (z.spieler.length === 1) return `Zählt · ${p[0]} Punkte`
  const hoechste = Math.max(...p)
  const vorn = z.spieler.filter((_, i) => p[i] === hoechste)
  return vorn.length === 1 ? `${vorn[0]} vorn · ${hoechste} Punkte` : `Gleichstand vorn · ${hoechste} Punkte`
}

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export type DatenZ = {
  /** Laufende Zählung; `null` = keine (Aufstellung wird gezeigt). */
  readonly zaehlung: Zaehlung | null
  /** Zuletzt eingegebene Namen, als Vorschlag für die nächste Zählung. */
  readonly letzteNamen: readonly string[]
  readonly schritt: number
}

export const LEER_Z: DatenZ = { zaehlung: null, letzteNamen: [], schritt: STANDARD_SCHRITT }

export const zuSpeicher = (daten: DatenZ) => ({ version: FORMAT_VERSION, ...daten })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const istText = (x: unknown): x is string => typeof x === 'string'

/** Prüft gespeicherte Rohdaten. `null` = unbrauchbar (fremde Version, beschädigt). */
export function ausSpeicher(roh: unknown): DatenZ | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION) return null

  let zaehlung: Zaehlung | null = null
  if (roh.zaehlung !== null) {
    const z = roh.zaehlung
    if (!istObjekt(z) || !Array.isArray(z.spieler) || !Array.isArray(z.verlauf)) return null
    const { spieler, verlauf } = z
    if (spieler.length < 1 || spieler.length > MAX_SPIELER) return null
    if (!spieler.every((name) => istText(name) && name.trim() !== '')) return null
    const istSchritt = (s: unknown) =>
      istObjekt(s) &&
      Number.isInteger(s.spieler) &&
      (s.spieler as number) >= 0 &&
      (s.spieler as number) < spieler.length &&
      Number.isInteger(s.wert) &&
      s.wert !== 0 &&
      Math.abs(s.wert as number) <= MAX_BETRAG
    if (!verlauf.every(istSchritt)) return null
    zaehlung = { spieler: spieler as string[], verlauf: verlauf as Schritt[] }
  }

  const namen = roh.letzteNamen
  const letzteNamen =
    Array.isArray(namen) && namen.length <= MAX_SPIELER && namen.every(istText) ? (namen as string[]) : []
  const schritt = (SCHRITTE as readonly unknown[]).includes(roh.schritt) ? (roh.schritt as number) : STANDARD_SCHRITT
  return { zaehlung, letzteNamen, schritt }
}
