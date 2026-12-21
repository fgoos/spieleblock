// Spielverlauf und Bestenliste (E18): fertige Partien aller Spiele, je Gerät. Ein Eintrag gehört
// zu genau einer Partie (ihre ID): Wird sie nach dem Ende per „Rückgängig" wieder geöffnet, fällt
// der Eintrag weg; wird sie wieder fertig oder korrigiert, gilt der neue Stand. Rein, ohne
// Svelte/DOM; getestet in verlauf.test.ts.
import { rangliste } from './rangliste'
import { gleicherName } from './spielerkartei'

/** Ältere Einträge fallen weg, wenn es mehr werden. */
export const MAX_EINTRAEGE = 1000

export type ErgebnisSpieler = { readonly name: string; readonly punkte: number; readonly platz: number }

export type Eintrag = {
  /** ID der Partie */
  readonly id: string
  /** Spiel-ID (k, kx, q, zaehler, liste) */
  readonly spiel: string
  /** Wann die Partie fertig wurde (ms) */
  readonly datum: number
  /** true = wer die wenigsten Punkte hat, gewinnt (Rundenliste) */
  readonly wenigerGewinnt: boolean
  readonly spieler: readonly ErgebnisSpieler[]
}

export type Verlauf = readonly Eintrag[]

/** Ergebnis aus Namen und Punkten: Plätze wie in der Rangliste (Gleichstand teilt den Platz). */
export function ergebnis(namen: readonly string[], punkte: readonly number[], wenigerGewinnt = false): ErgebnisSpieler[] {
  const liste = rangliste(namen.map((name, i) => ({ i, punkte: wenigerGewinnt ? -punkte[i] : punkte[i] })))
  return namen.map((name, i) => ({ name, punkte: punkte[i], platz: liste.find((e) => e.i === i)!.platz }))
}

/** Trägt eine fertige Partie ein oder aktualisiert sie (gleiche ID: Datum bleibt). */
export function trageEin(v: Verlauf, neu: Omit<Eintrag, 'datum'>, jetzt: number): Verlauf {
  const alt = v.find((e) => e.id === neu.id)
  if (alt) return v.map((e) => (e.id === neu.id ? { ...neu, datum: alt.datum } : e))
  const mehr = [...v, { ...neu, datum: jetzt }]
  return mehr.length > MAX_EINTRAEGE ? mehr.slice(mehr.length - MAX_EINTRAEGE) : mehr
}

export const entferne = (v: Verlauf, id: string): Verlauf => (v.some((e) => e.id === id) ? v.filter((e) => e.id !== id) : v)

/** Einträge eines Spiels, neueste zuerst. */
export const eintraegeVon = (v: Verlauf, spiel: string) =>
  v.filter((e) => e.spiel === spiel).sort((a, b) => b.datum - a.datum)

export type Bilanz = {
  readonly name: string
  readonly partien: number
  /** Siege zählen nur in Partien mit mindestens zwei Spielern; `null` = nie gegen andere gespielt */
  readonly siege: number | null
  readonly schnitt: number
  /** Beste Punktzahl: die höchste, bei „wenigste gewinnen" die niedrigste */
  readonly rekord: number
}

/** Bestenliste aus den Einträgen eines Spiels; derselbe Name in anderer Schreibweise zählt zusammen. */
export function bestenliste(eintraege: readonly Eintrag[]): Bilanz[] {
  const wenigerGewinnt = eintraege.length > 0 && eintraege.every((e) => e.wenigerGewinnt)
  const besser = (a: number, b: number) => (wenigerGewinnt ? Math.min(a, b) : Math.max(a, b))
  // neueste zuerst: die zuletzt benutzte Schreibweise gewinnt
  const sortiert = [...eintraege].sort((a, b) => b.datum - a.datum)
  const bilanzen: { name: string; partien: number; siege: number | null; summe: number; rekord: number }[] = []
  for (const e of sortiert) {
    const gegenAndere = e.spieler.length > 1
    for (const s of e.spieler) {
      let b = bilanzen.find((x) => gleicherName(x.name, s.name))
      if (!b) {
        b = { name: s.name, partien: 0, siege: null, summe: 0, rekord: s.punkte }
        bilanzen.push(b)
      }
      b.partien++
      b.summe += s.punkte
      b.rekord = besser(b.rekord, s.punkte)
      if (gegenAndere) b.siege = (b.siege ?? 0) + (s.platz === 1 ? 1 : 0)
    }
  }
  return bilanzen
    .map(({ summe, ...b }) => ({ ...b, schnitt: summe / b.partien }))
    .sort(
      (a, b) =>
        (b.siege ?? -1) - (a.siege ?? -1) ||
        (wenigerGewinnt ? a.schnitt - b.schnitt : b.schnitt - a.schnitt) ||
        a.name.localeCompare(b.name, 'de'),
    )
}

// ---------------------------------------------------------------------------
// Speichern

/** Bei jeder inkompatiblen Änderung erhöhen und eine Umwandlung für die alte Version ergänzen. */
export const FORMAT_VERSION = 1

export const zuSpeicher = (v: Verlauf) => ({ version: FORMAT_VERSION, eintraege: v })

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const istZahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

function istEintrag(x: unknown): x is Eintrag {
  if (!istObjekt(x) || typeof x.id !== 'string' || x.id === '' || typeof x.spiel !== 'string') return false
  if (!istZahl(x.datum) || typeof x.wenigerGewinnt !== 'boolean' || !Array.isArray(x.spieler) || x.spieler.length < 1)
    return false
  return x.spieler.every(
    (s) => istObjekt(s) && typeof s.name === 'string' && istZahl(s.punkte) && Number.isInteger(s.platz) && (s.platz as number) >= 1,
  )
}

/** Prüft gespeicherte Rohdaten; unbrauchbare Einträge fallen einzeln weg, fremde Versionen ganz. */
export function ausSpeicher(roh: unknown): Verlauf | null {
  if (!istObjekt(roh) || roh.version !== FORMAT_VERSION || !Array.isArray(roh.eintraege)) return null
  const gut: Eintrag[] = []
  for (const e of roh.eintraege.slice(-MAX_EINTRAEGE)) if (istEintrag(e) && !gut.some((g) => g.id === e.id)) gut.push(e)
  return gut
}
