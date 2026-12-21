// Wie ein Würfelblock-Spiel gespeichert wird – und die Prüfung beim Laden. Gespeicherte Daten
// können von einer älteren App-Version stammen oder beschädigt sein: Dann lieber neu anfangen
// als abstürzen. Rein, ohne Svelte/DOM; getestet in speicherformat.test.ts.
import { MAX_SPIELER, type Spielstand } from './partie'
import type { Regelwerk } from './regelwerk'

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export type Daten<F extends string = string> = {
  /** Laufende oder beendete Partie; `null` = keine (Aufstellung wird gezeigt). */
  readonly stand: Spielstand<F> | null
  /** Zuletzt eingegebene Namen, als Vorschlag für die nächste Partie. */
  readonly letzteNamen: readonly string[]
}

export const LEER: Daten<never> = { stand: null, letzteNamen: [] }

export const zuSpeicher = <F extends string>(daten: Daten<F>) => ({ version: FORMAT_VERSION, ...daten })

// ---------------------------------------------------------------------------
// Prüfung

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const istText = (x: unknown): x is string => typeof x === 'string'
const istIndex = (x: unknown, laenge: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < laenge

/** Prüft gespeicherte Rohdaten gegen das Regelwerk. `null` = unbrauchbar (fremde Version, beschädigt). */
export function ausSpeicher<F extends string>(rw: Regelwerk<F>, roh: unknown): Daten<F> | null {
  const istFeld = (x: unknown): x is F => istText(x) && (rw.felder as readonly string[]).includes(x)
  const istWertOderLeer = (feld: F, x: unknown) =>
    x === null || (typeof x === 'number' && rw.erlaubteWerte(feld).includes(x))
  const istBlock = (x: unknown) =>
    istObjekt(x) &&
    Object.entries(x).every(([feld, wert]) => istFeld(feld) && typeof wert === 'number' && rw.erlaubteWerte(feld).includes(wert))

  /** Chips: je Spieler eine Liste von Zügen (0 … Kästchenzahl), höchstens `rw.chips` lang. */
  const istChipListe = (x: unknown) =>
    Array.isArray(x) && x.length <= rw.chips && x.every((zug) => istIndex(zug, rw.felder.length))

  function istSchritt(x: unknown, spielerzahl: number): boolean {
    if (!istObjekt(x) || !istIndex(x.spieler, spielerzahl)) return false
    if ('chip' in x) return x.chip === true && rw.chips > 0
    return istFeld(x.feld) && istWertOderLeer(x.feld, x.vorher) && istWertOderLeer(x.feld, x.nachher)
  }

  function liesStand(x: unknown): Spielstand<F> | null {
    if (!istObjekt(x) || !istObjekt(x.partie) || !Array.isArray(x.verlauf)) return null
    const { spieler, bloecke, chips } = x.partie
    if (!Array.isArray(spieler) || spieler.length < 1 || spieler.length > MAX_SPIELER) return null
    if (!spieler.every((name) => istText(name) && name.trim() !== '')) return null
    if (!Array.isArray(bloecke) || bloecke.length !== spieler.length || !bloecke.every(istBlock)) return null
    if (chips !== undefined && (!Array.isArray(chips) || chips.length !== spieler.length || !chips.every(istChipListe)))
      return null
    if (!x.verlauf.every((s) => istSchritt(s, spieler.length))) return null
    if (x.id !== undefined && (!istText(x.id) || x.id === '')) return null
    return x as Spielstand<F>
  }

  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION) return null
  const stand = roh.stand === null ? null : liesStand(roh.stand)
  if (stand === null && roh.stand !== null) return null
  const namen = roh.letzteNamen
  const letzteNamen =
    Array.isArray(namen) && namen.length <= MAX_SPIELER && namen.every(istText) ? (namen as string[]) : []
  return { stand, letzteNamen }
}
