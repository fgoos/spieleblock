// Wizard: Stiche ansagen, spielen, Stiche zählen – die App rechnet. Wertung (laut Anleitung,
// in eigenen Worten): richtig angesagt = 20 Punkte + 10 je Stich; daneben = −10 je Stich
// Abstand. 60 Karten: Runde n hat n Karten je Spieler, gespielt werden 60 / Spielerzahl Runden.
// Rein, ohne Svelte/DOM; getestet in regeln.test.ts.
import { bereinigeName } from '../../lib/spieler'

export const MIN_SPIELER = 3
export const MAX_SPIELER = 6
export const KARTEN = 60

/** Eine Runde: erst die Ansagen, nach dem Spielen die Stiche (`null` = noch nicht gezählt). */
export type Runde = { readonly ansagen: readonly number[]; readonly stiche: readonly number[] | null }

export type Partie = {
  /** Anzeigenamen in Sitzreihenfolge; der Erste gibt in Runde 1. */
  readonly spieler: readonly string[]
  readonly runden: readonly Runde[]
  /** Kennung für den Spielverlauf (lib/verlauf.ts) */
  readonly id?: string
}

export const rundenzahl = (spielerzahl: number) => KARTEN / spielerzahl

export function neuePartie(namen: readonly string[]): Partie {
  if (namen.length < MIN_SPIELER || namen.length > MAX_SPIELER) {
    throw new Error(`Wizard spielt man zu ${MIN_SPIELER} bis ${MAX_SPIELER}, nicht zu ${namen.length}`)
  }
  return { spieler: namen.map(bereinigeName), runden: [] }
}

export type Schritt = { art: 'ansagen'; runde: number } | { art: 'stiche'; runde: number } | { art: 'ende' }

/** Was als Nächstes dran ist: Ansagen für Runde n, Stiche für Runde n, oder das Ende. */
export function naechsterSchritt(p: Partie): Schritt {
  const letzte = p.runden.at(-1)
  if (letzte && letzte.stiche === null) return { art: 'stiche', runde: p.runden.length }
  if (p.runden.length >= rundenzahl(p.spieler.length)) return { art: 'ende' }
  return { art: 'ansagen', runde: p.runden.length + 1 }
}

/** Wer in Runde n gibt (reihum, der Erste beginnt); angesagt und ausgespielt wird ab dem Nächsten. */
export const geber = (p: Partie, runde: number) => (runde - 1) % p.spieler.length

const istAnzahl = (w: unknown, max: number) => Number.isInteger(w) && (w as number) >= 0 && (w as number) <= max

export function sageAn(p: Partie, ansagen: readonly number[]): Partie {
  const s = naechsterSchritt(p)
  if (s.art !== 'ansagen') throw new Error('Gerade sind keine Ansagen dran')
  if (ansagen.length !== p.spieler.length || !ansagen.every((a) => istAnzahl(a, s.runde))) {
    throw new Error(`Ansagen müssen zwischen 0 und ${s.runde} liegen`)
  }
  return { ...p, runden: [...p.runden, { ansagen: [...ansagen], stiche: null }] }
}

export function zaehleStiche(p: Partie, stiche: readonly number[]): Partie {
  const s = naechsterSchritt(p)
  if (s.art !== 'stiche') throw new Error('Gerade sind keine Stiche dran')
  if (stiche.length !== p.spieler.length || !stiche.every((x) => istAnzahl(x, s.runde))) {
    throw new Error(`Stiche müssen zwischen 0 und ${s.runde} liegen`)
  }
  const summe = stiche.reduce((a, b) => a + b, 0)
  if (summe !== s.runde) throw new Error(`Zusammen gibt es ${s.runde} Stiche, eingetragen sind ${summe}`)
  return { ...p, runden: p.runden.map((r, i) => (i === p.runden.length - 1 ? { ...r, stiche: [...stiche] } : r)) }
}

/** Einen Schritt zurück: gezählte Stiche wieder öffnen, oder offene Ansagen zurücknehmen. */
export function rueckgaengig(p: Partie): Partie {
  const letzte = p.runden.at(-1)
  if (!letzte) return p
  if (letzte.stiche !== null) {
    return { ...p, runden: p.runden.map((r, i) => (i === p.runden.length - 1 ? { ...r, stiche: null } : r)) }
  }
  return { ...p, runden: p.runden.slice(0, -1) }
}

/** Punkte einer Runde für einen Spieler */
export const rundenpunkte = (ansage: number, stiche: number) =>
  ansage === stiche ? 20 + 10 * stiche : -10 * Math.abs(ansage - stiche)

/** Punkte je Spieler aus allen gezählten Runden */
export function punkte(p: Partie): number[] {
  return p.spieler.map((_, i) =>
    p.runden.reduce((summe, r) => summe + (r.stiche ? rundenpunkte(r.ansagen[i], r.stiche[i]) : 0), 0),
  )
}

/** Für „Weiterspielen" im Startmenü */
export function kurzstatus(p: Partie): string {
  const s = naechsterSchritt(p)
  if (s.art === 'ende') return 'Partie beendet · Endstand ansehen'
  const von = rundenzahl(p.spieler.length)
  return `Runde ${s.runde} von ${von} · ${s.art === 'ansagen' ? 'Ansagen' : 'Stiche zählen'}`
}

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export type DatenW = {
  /** Laufende Partie; `null` = keine (Aufstellung wird gezeigt). */
  readonly partie: Partie | null
  readonly letzteNamen: readonly string[]
}

export const LEER_W: DatenW = { partie: null, letzteNamen: [] }

export const zuSpeicher = (daten: DatenW) => ({ version: FORMAT_VERSION, ...daten })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Prüft gespeicherte Rohdaten. `null` = unbrauchbar (fremde Version, beschädigt). */
export function ausSpeicher(roh: unknown): DatenW | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION) return null
  let partie: Partie | null = null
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
        if (!istObjekt(r) || !Array.isArray(r.ansagen)) return null
        probe = sageAn(probe, r.ansagen as number[])
        if (r.stiche !== null) {
          if (!Array.isArray(r.stiche)) return null
          probe = zaehleStiche(probe, r.stiche as number[])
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
  return { partie, letzteNamen }
}
