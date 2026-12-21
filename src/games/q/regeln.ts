// Regeln von Qwixx als reine Funktionen – ohne Svelte, ohne DOM, ohne Abhängigkeiten
// (so kann auch der Klicktest sie direkt lesen).
// Quelle: offizielle Spielregel (Steffen Benndorf, Nürnberger-Spielkarten-Verlag), gelesen
// 2026-12-17, hier in eigenen Worten umgesetzt. Jeder hat seinen eigenen Block (E12):
// - vier Farbreihen, Rot und Gelb von 2 bis 12, Grün und Blau von 12 bis 2
// - angekreuzt wird nur rechts vom letzten Kreuz; Ausgelassenes ist verloren
// - die Zahl ganz rechts erst ab 5 Kreuzen in der Reihe; dann zählt das Schloss als
//   zusätzliches Kreuz, und die Reihe ist für alle geschlossen
// - Fehlwurf: −5 Punkte; Spielende beim 4. Fehlwurf oder wenn zwei Reihen geschlossen sind
// Gespeichert wird die Liste der Aktionen; der Block entsteht durch Nachspielen. Damit ist
// jeder gespeicherte Stand automatisch nach den Regeln geprüft.

export const FARBEN = ['rot', 'gelb', 'gruen', 'blau'] as const
export type Farbe = (typeof FARBEN)[number]

export const FARB_NAME: Record<Farbe, string> = { rot: 'Rot', gelb: 'Gelb', gruen: 'Grün', blau: 'Blau' }

const AUFSTEIGEND = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
const ABSTEIGEND = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const
/** Die Zahlen jeder Reihe von links nach rechts (bzw. auf dem Handy von oben nach unten). */
export const ZAHLEN: Record<Farbe, readonly number[]> = {
  rot: AUFSTEIGEND,
  gelb: AUFSTEIGEND,
  gruen: ABSTEIGEND,
  blau: ABSTEIGEND,
}

export const KREUZE_ZUM_SCHLIESSEN = 5
export const MAX_FEHLWUERFE = 4
export const FEHLWURF_PUNKTE = 5
/** Punkte je Anzahl Kreuze in einer Reihe (0 bis 12 Kreuze, Schloss mitgezählt). */
export const PUNKTE_JE_KREUZE = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78] as const

export type Aktion =
  | { readonly art: 'kreuz'; readonly farbe: Farbe; readonly zahl: number }
  | { readonly art: 'fehlwurf' }
  /** Ein anderer Spieler hat die Reihe abgeschlossen. */
  | { readonly art: 'geschlossen'; readonly farbe: Farbe }

export type Reihe = {
  /** Angekreuzte Zahlen, in der Reihenfolge der Reihe. */
  readonly kreuze: readonly number[]
  /** `selbst` = mit der letzten Zahl abgeschlossen (Schloss zählt als Kreuz); `andere` = von jemand anderem. */
  readonly geschlossen: null | 'selbst' | 'andere'
}

export type BlockQ = {
  readonly reihen: Readonly<Record<Farbe, Reihe>>
  readonly fehlwuerfe: number
}

const LEERE_REIHE: Reihe = { kreuze: [], geschlossen: null }

export const leererBlock = (): BlockQ => ({
  reihen: { rot: LEERE_REIHE, gelb: LEERE_REIHE, gruen: LEERE_REIHE, blau: LEERE_REIHE },
  fehlwuerfe: 0,
})

/** Stelle einer Zahl in ihrer Reihe (0 = ganz links), -1 wenn es sie dort nicht gibt. */
export const stelle = (farbe: Farbe, zahl: number) => ZAHLEN[farbe].indexOf(zahl)
const letzteStelle = (farbe: Farbe, reihe: Reihe) => Math.max(-1, ...reihe.kreuze.map((z) => stelle(farbe, z)))
const istLetzteZahl = (farbe: Farbe, zahl: number) => stelle(farbe, zahl) === ZAHLEN[farbe].length - 1

/** Kreuze einer Reihe für die Wertung: das Schloss zählt mit, wenn man selbst abgeschlossen hat. */
export const kreuzZahl = (reihe: Reihe) => reihe.kreuze.length + (reihe.geschlossen === 'selbst' ? 1 : 0)

export const geschlosseneReihen = (block: BlockQ) => FARBEN.filter((f) => block.reihen[f].geschlossen !== null)

/** Warum eine Zahl gerade nicht angekreuzt werden kann; `null` = sie kann. */
export function warumNicht(block: BlockQ, farbe: Farbe, zahl: number): string | null {
  const reihe = block.reihen[farbe]
  const s = stelle(farbe, zahl)
  if (s < 0) return `${zahl} gibt es in der Reihe ${FARB_NAME[farbe]} nicht`
  if (reihe.geschlossen) return `Die Reihe ${FARB_NAME[farbe]} ist geschlossen`
  if (s <= letzteStelle(farbe, reihe)) return 'Angekreuzt wird nur rechts vom letzten Kreuz'
  if (istLetzteZahl(farbe, zahl) && reihe.kreuze.length < KREUZE_ZUM_SCHLIESSEN)
    return `Die ${zahl} erst ab ${KREUZE_ZUM_SCHLIESSEN} Kreuzen in dieser Reihe`
  return null
}

export const kannKreuzen = (block: BlockQ, farbe: Farbe, zahl: number) => warumNicht(block, farbe, zahl) === null

/** Ausgelassen = links vom letzten Kreuz und nicht angekreuzt (darf nie mehr angekreuzt werden). */
export const istAusgelassen = (block: BlockQ, farbe: Farbe, zahl: number) => {
  const reihe = block.reihen[farbe]
  return !reihe.kreuze.includes(zahl) && stelle(farbe, zahl) < letzteStelle(farbe, reihe)
}

/** Wendet eine Aktion an und gibt einen neuen Block zurück; wirft, wenn sie gegen die Regeln verstößt. */
export function anwenden(block: BlockQ, aktion: Aktion): BlockQ {
  switch (aktion.art) {
    case 'kreuz': {
      const { farbe, zahl } = aktion
      const grund = warumNicht(block, farbe, zahl)
      if (grund) throw new Error(grund)
      const reihe = block.reihen[farbe]
      const neu: Reihe = {
        kreuze: [...reihe.kreuze, zahl],
        geschlossen: istLetzteZahl(farbe, zahl) ? 'selbst' : null,
      }
      return { ...block, reihen: { ...block.reihen, [farbe]: neu } }
    }
    case 'fehlwurf':
      if (block.fehlwuerfe >= MAX_FEHLWUERFE) throw new Error(`Mehr als ${MAX_FEHLWUERFE} Fehlwürfe gibt es nicht`)
      return { ...block, fehlwuerfe: block.fehlwuerfe + 1 }
    case 'geschlossen': {
      const reihe = block.reihen[aktion.farbe]
      if (reihe.geschlossen) throw new Error(`Die Reihe ${FARB_NAME[aktion.farbe]} ist schon geschlossen`)
      return { ...block, reihen: { ...block.reihen, [aktion.farbe]: { ...reihe, geschlossen: 'andere' } } }
    }
  }
}

/** Der Block nach allen Aktionen; wirft bei der ersten unerlaubten. */
export const nachspielen = (aktionen: readonly Aktion[]) => aktionen.reduce(anwenden, leererBlock())

export type Wertung = {
  readonly reihen: Readonly<Record<Farbe, { kreuze: number; punkte: number }>>
  readonly fehlwuerfe: number
  readonly abzug: number
  readonly gesamt: number
}

export function wertung(block: BlockQ): Wertung {
  const reihen = Object.fromEntries(
    FARBEN.map((f) => {
      const kreuze = kreuzZahl(block.reihen[f])
      return [f, { kreuze, punkte: PUNKTE_JE_KREUZE[kreuze] }]
    }),
  ) as Record<Farbe, { kreuze: number; punkte: number }>
  const abzug = block.fehlwuerfe * FEHLWURF_PUNKTE
  const gesamt = FARBEN.reduce((s, f) => s + reihen[f].punkte, 0) - abzug
  return { reihen, fehlwuerfe: block.fehlwuerfe, abzug, gesamt }
}

/** Spielende laut Regel: zwei geschlossene Reihen (egal von wem) oder der vierte eigene Fehlwurf. */
export function spielende(block: BlockQ): null | 'zwei Reihen' | 'vier Fehlwürfe' {
  if (geschlosseneReihen(block).length >= 2) return 'zwei Reihen'
  if (block.fehlwuerfe >= MAX_FEHLWUERFE) return 'vier Fehlwürfe'
  return null
}

/** Kurze Beschreibung einer Aktion, z. B. für „Rückgängig: Rot 7". */
export function beschreibe(aktion: Aktion): string {
  switch (aktion.art) {
    case 'kreuz':
      return `${FARB_NAME[aktion.farbe]} ${aktion.zahl}`
    case 'fehlwurf':
      return 'Fehlwurf'
    case 'geschlossen':
      return `${FARB_NAME[aktion.farbe]} von anderen geschlossen`
  }
}

// ---------------------------------------------------------------------------
// Speichern: Formatversion + Aktionen; beim Laden wird nachgespielt (= geprüft)

export const FORMAT_VERSION = 1
export type DatenQ = {
  readonly aktionen: readonly Aktion[]
  /** Kennung der Partie für den Spielverlauf (lib/verlauf.ts); ältere Partien haben noch keine. */
  readonly id?: string
}
export const LEER_Q: DatenQ = { aktionen: [] }
export const zuSpeicher = (daten: DatenQ) => ({ version: FORMAT_VERSION, ...daten })

const istFarbe = (x: unknown): x is Farbe => typeof x === 'string' && (FARBEN as readonly string[]).includes(x)

function istAktion(x: unknown): x is Aktion {
  if (typeof x !== 'object' || x === null) return false
  const a = x as Record<string, unknown>
  if (a.art === 'kreuz') return istFarbe(a.farbe) && Number.isInteger(a.zahl)
  if (a.art === 'geschlossen') return istFarbe(a.farbe)
  return a.art === 'fehlwurf'
}

/** `null` = unbrauchbar (fremde Version, beschädigt oder gegen die Regeln). */
export function ausSpeicher(roh: unknown): DatenQ | null {
  if (typeof roh !== 'object' || roh === null) return null
  const r = roh as Record<string, unknown>
  if (r.version !== FORMAT_VERSION || !Array.isArray(r.aktionen) || !r.aktionen.every(istAktion)) return null
  try {
    nachspielen(r.aktionen)
  } catch {
    return null
  }
  return typeof r.id === 'string' && r.id !== '' ? { aktionen: r.aktionen, id: r.id } : { aktionen: r.aktionen }
}
