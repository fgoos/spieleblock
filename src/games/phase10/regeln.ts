// Phase 10: Wer welche Phase geschafft hat und wie viele Strafpunkte jeder bekommt, Runde für
// Runde. Regeln laut Anleitung, in eigenen Worten: Wer seine Phase in einer Runde schafft, macht
// in der nächsten die nächste; sonst dieselbe noch einmal. Strafpunkte für Karten, die am
// Rundenende noch auf der Hand sind: 5 je Karte 1–9, 10 je Karte 10–12, 15 je Aussetzen, 25 je
// Joker. Es gewinnt, wer Phase 10 als Erster schafft; schaffen sie mehrere in derselben Runde,
// gewinnt, wer weniger Strafpunkte hat. Rein, ohne Svelte/DOM; getestet in regeln.test.ts.
import { bereinigeName } from '../../lib/spieler'

export const MIN_SPIELER = 2
export const MAX_SPIELER = 6

/** Die zehn Phasen, kurz in eigenen Worten (Drilling = 3 gleiche Zahlen, Folge = Zahlen der Reihe nach). */
export const PHASEN = [
  '2 Drillinge',
  'Drilling + Viererfolge',
  'Vierling + Viererfolge',
  'Siebenerfolge',
  'Achterfolge',
  'Neunerfolge',
  '2 Vierlinge',
  '7 Karten einer Farbe',
  'Fünfling + Zwilling',
  'Fünfling + Drilling',
] as const

/** Strafpunkte je Karte, die am Rundenende noch auf der Hand ist */
export const KARTENPUNKTE = [
  { wert: 5, karte: '1–9' },
  { wert: 10, karte: '10–12' },
  { wert: 15, karte: 'Aussetzen' },
  { wert: 25, karte: 'Joker' },
] as const

/** Mehr Strafpunkte in einer Runde gehen nicht (Schutz vor Tippfehlern und kaputten Daten). */
const MAX_RUNDENPUNKTE = 999

export type Runde = { readonly geschafft: readonly boolean[]; readonly punkte: readonly number[] }

export type Partie = {
  readonly spieler: readonly string[]
  readonly runden: readonly Runde[]
  /** Kennung für den Spielverlauf (lib/verlauf.ts) */
  readonly id?: string
}

export function neuePartie(namen: readonly string[]): Partie {
  if (namen.length < MIN_SPIELER || namen.length > MAX_SPIELER) {
    throw new Error(`Phase 10 spielt man zu ${MIN_SPIELER} bis ${MAX_SPIELER}, nicht zu ${namen.length}`)
  }
  return { spieler: namen.map(bereinigeName), runden: [] }
}

/** Wie viele Phasen ein Spieler geschafft hat (0–10) */
export const geschafft = (p: Partie, spieler: number) => p.runden.filter((r) => r.geschafft[spieler]).length

/** Die Phase, an der ein Spieler gerade arbeitet (1–10); 11 = alle geschafft */
export const phaseVon = (p: Partie, spieler: number) => geschafft(p, spieler) + 1

export const strafpunkte = (p: Partie) => p.spieler.map((_, i) => p.runden.reduce((s, r) => s + r.punkte[i], 0))

/** Vorbei, sobald jemand Phase 10 geschafft hat (am Ende einer Runde). */
export const istVorbei = (p: Partie) => p.spieler.some((_, i) => geschafft(p, i) === PHASEN.length)

export const leereRunde = (p: Partie): Runde => ({
  geschafft: p.spieler.map(() => false),
  punkte: p.spieler.map(() => 0),
})

const istPunkte = (x: unknown) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= MAX_RUNDENPUNKTE && (x as number) % 5 === 0

/** Schließt eine Runde ab. Wirft bei Unsinn (z. B. Phase über 10, Punkte nicht in 5er-Schritten). */
export function schliesseRunde(p: Partie, r: Runde): Partie {
  if (istVorbei(p)) throw new Error('Die Partie ist schon vorbei')
  const n = p.spieler.length
  if (r.geschafft.length !== n || r.punkte.length !== n) throw new Error('Die Runde passt nicht zu den Spielern')
  if (!r.geschafft.every((g) => typeof g === 'boolean')) throw new Error('„Geschafft" muss ja oder nein sein')
  if (!r.punkte.every(istPunkte)) throw new Error('Strafpunkte gehen in 5er-Schritten von 0 bis 999')
  return { ...p, runden: [...p.runden, { geschafft: [...r.geschafft], punkte: [...r.punkte] }] }
}

/** Nimmt die letzte Runde zurück und gibt sie mit, damit man sie korrigieren kann. */
export function rueckgaengig(p: Partie): { partie: Partie; runde: Runde | null } {
  const letzte = p.runden.at(-1)
  return letzte ? { partie: { ...p, runden: p.runden.slice(0, -1) }, runde: letzte } : { partie: p, runde: null }
}

/**
 * Plätze: mehr geschaffte Phasen vorn, bei gleich vielen weniger Strafpunkte. Wer in beidem
 * gleich ist, teilt den Platz (bei Phase 10 laut Anleitung: Stechen).
 */
export function plaetze(p: Partie): number[] {
  const werte = p.spieler.map((_, i) => ({ g: geschafft(p, i), s: strafpunkte(p)[i] }))
  return werte.map((w) => 1 + werte.filter((x) => x.g > w.g || (x.g === w.g && x.s < w.s)).length)
}

/** Für „Weiterspielen" im Startmenü */
export function kurzstatus(p: Partie): string {
  if (istVorbei(p)) return 'Partie beendet · Endstand ansehen'
  const runde = `Runde ${p.runden.length + 1}`
  if (p.runden.length === 0) return runde
  const pl = plaetze(p)
  const vorn = p.spieler.filter((_, i) => pl[i] === 1)
  return vorn.length === 1 ? `${runde} · ${vorn[0]} vorn` : `${runde} · Gleichstand vorn`
}

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export type DatenP = {
  /** Laufende Partie; `null` = keine (Aufstellung wird gezeigt). */
  readonly partie: Partie | null
  /** Die Runde, die gerade eingetragen wird (überlebt so auch das Schließen der App) */
  readonly entwurf: Runde | null
  readonly letzteNamen: readonly string[]
}

export const LEER_P: DatenP = { partie: null, entwurf: null, letzteNamen: [] }

export const zuSpeicher = (daten: DatenP) => ({ version: FORMAT_VERSION, ...daten })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Prüft gespeicherte Rohdaten. `null` = unbrauchbar (fremde Version, beschädigt). */
export function ausSpeicher(roh: unknown): DatenP | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION) return null
  let partie: Partie | null = null
  let entwurf: Runde | null = null
  if (roh.partie !== null) {
    const p = roh.partie
    if (!istObjekt(p) || !Array.isArray(p.spieler) || !Array.isArray(p.runden)) return null
    const n = p.spieler.length
    if (n < MIN_SPIELER || n > MAX_SPIELER || !p.spieler.every((s) => typeof s === 'string' && s.trim() !== '')) return null
    if (p.id !== undefined && (typeof p.id !== 'string' || p.id === '')) return null
    // Runden nachspielen: so gilt jede Regel auch für gespeicherte Daten
    let probe: Partie = { spieler: p.spieler as string[], runden: [] }
    try {
      for (const r of p.runden) {
        if (!istObjekt(r) || !Array.isArray(r.geschafft) || !Array.isArray(r.punkte)) return null
        probe = schliesseRunde(probe, r as unknown as Runde)
      }
      if (roh.entwurf !== null && roh.entwurf !== undefined) {
        const e = roh.entwurf
        if (!istObjekt(e) || !Array.isArray(e.geschafft) || !Array.isArray(e.punkte)) return null
        if (!istVorbei(probe)) {
          schliesseRunde(probe, e as unknown as Runde) // nur prüfen
          entwurf = { geschafft: [...(e.geschafft as boolean[])], punkte: [...(e.punkte as number[])] }
        }
      }
    } catch {
      return null
    }
    partie = p.id === undefined ? probe : { ...probe, id: p.id as string }
  }
  const namen = roh.letzteNamen
  const letzteNamen =
    Array.isArray(namen) && namen.length <= MAX_SPIELER && namen.every((x) => typeof x === 'string') ? (namen as string[]) : []
  return { partie, entwurf, letzteNamen }
}
