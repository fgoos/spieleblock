// Eine Partie im Würfelblock (Kniffel, Kniffel Extreme): mehrere Spieler, je ein Block,
// Zusatzwurf-Chips (falls das Spiel sie hat) und der Verlauf für „Rückgängig".
// Reine Funktionen ohne Svelte/DOM; jede Änderung liefert einen neuen Stand zurück.
import { rangliste } from '../../lib/rangliste'
import { blockLogik, type Eintraege, type Regelwerk } from './regelwerk'

export const MAX_SPIELER = 8
export const MAX_NAME = 20

export type Partie<F extends string = string> = {
  /** Anzeigenamen in Spielreihenfolge. */
  readonly spieler: readonly string[]
  /** Ein Block je Spieler, gleiche Reihenfolge wie `spieler`. */
  readonly bloecke: readonly Eintraege<F>[]
  /**
   * Nur bei Spielen mit Chips: je Spieler die Züge, in denen er einen Chip eingesetzt hat
   * (gemessen als Zahl der Kästchen, die er zu dem Zeitpunkt schon belegt hatte).
   */
  readonly chips?: readonly (readonly number[])[]
}

/** Eine Änderung an einem Kästchen; `null` = Kästchen war bzw. ist leer. */
export type FeldSchritt<F extends string = string> = {
  readonly spieler: number
  readonly feld: F
  readonly vorher: number | null
  readonly nachher: number | null
}
/** Ein eingesetzter Zusatzwurf-Chip. */
export type ChipSchritt = { readonly spieler: number; readonly chip: true }
export type Schritt<F extends string = string> = FeldSchritt<F> | ChipSchritt

export const istChipSchritt = (s: Schritt<string>): s is ChipSchritt => 'chip' in s

/** Alles, was eine laufende Partie ausmacht (so wird sie auch gespeichert). */
export type Spielstand<F extends string = string> = {
  readonly partie: Partie<F>
  readonly verlauf: readonly Schritt<F>[]
}

export const standardName = (index: number) => `Spieler ${index + 1}`

/** Leere Namen werden zu „Spieler n", Leerzeichen zusammengefasst, zu lange Namen gekürzt. */
export function bereinigeName(name: string, index: number): string {
  const kurz = Array.from(name.trim().replace(/\s+/g, ' ')).slice(0, MAX_NAME).join('').trim()
  return kurz || standardName(index)
}

/** Der Spielablauf für ein bestimmtes Regelwerk. */
export function partieLogik<F extends string>(rw: Regelwerk<F>) {
  const block = blockLogik(rw)

  function neuePartie(namen: readonly string[]): Partie<F> {
    if (namen.length < 1 || namen.length > MAX_SPIELER) {
      throw new Error(`Eine Partie braucht 1 bis ${MAX_SPIELER} Spieler, nicht ${namen.length}`)
    }
    const spieler = namen.map(bereinigeName)
    const partie: Partie<F> = { spieler, bloecke: spieler.map(() => ({})) }
    return rw.chips > 0 ? { ...partie, chips: spieler.map(() => []) } : partie
  }

  /**
   * Setzt, ändert oder leert (`wert = null`) ein Kästchen. Ungültige Werte werfen einen
   * Fehler, denselben wie beim ersten Eintragen.
   */
  function setzeWert(p: Partie<F>, spieler: number, feld: F, wert: number | null): Partie<F> {
    const alt = p.bloecke[spieler]
    if (alt === undefined) throw new Error(`Spieler ${spieler} gibt es in dieser Partie nicht`)
    const ohne: Eintraege<F> = { ...alt }
    delete ohne[feld]
    const neu = wert === null ? ohne : block.eintragen(ohne, feld, wert)
    return { ...p, bloecke: p.bloecke.map((b, i) => (i === spieler ? neu : b)) }
  }

  const istPartieFertig = (p: Partie<F>) => p.bloecke.every(block.istFertig)

  /**
   * Wer dran ist: der Spieler mit den wenigsten belegten Kästchen, bei Gleichstand der
   * vorderste. Ergibt sich aus dem Block selbst, muss also nicht mitgeführt werden.
   * `null`, wenn alle fertig sind.
   */
  function amZug(p: Partie<F>): number | null {
    if (istPartieFertig(p)) return null
    let wer = 0
    p.bloecke.forEach((b, i) => {
      if (block.belegt(b) < block.belegt(p.bloecke[wer])) wer = i
    })
    return wer
  }

  /** Laufende Runde (1 bis Zahl der Kästchen); `null`, wenn die Partie fertig ist. */
  const runde = (p: Partie<F>): number | null =>
    istPartieFertig(p) ? null : Math.min(...p.bloecke.map(block.belegt)) + 1

  /** Für „Weiterspielen" im Startmenü, z. B. „Runde 7 von 13 · Blau ist dran". */
  function kurzstatus(p: Partie<F>): string {
    const wer = amZug(p)
    const r = runde(p)
    if (wer === null || r === null) return 'Partie beendet · Endstand ansehen'
    const dran = p.spieler.length > 1 ? ` · ${p.spieler[wer]} ist dran` : ''
    return `Runde ${r} von ${rw.felder.length}${dran}`
  }

  /** Rangliste nach Gesamtpunkten; bei Gleichstand teilen sich Spieler den Platz. */
  const endstand = (p: Partie<F>) =>
    rangliste(p.spieler.map((name, spieler) => ({ name, spieler, punkte: block.gesamt(p.bloecke[spieler]) })))

  // -------------------------------------------------------------------------
  // Zusatzwurf-Chips: je Spieler `rw.chips` Stück, höchstens einer pro Zug.

  const chipsUebrig = (p: Partie<F>, spieler: number) => rw.chips - (p.chips?.[spieler]?.length ?? 0)

  /** Hat der Spieler in seinem laufenden Zug schon einen Chip eingesetzt? */
  const chipImZug = (p: Partie<F>, spieler: number) =>
    p.chips?.[spieler]?.includes(block.belegt(p.bloecke[spieler])) ?? false

  /** Nur wer am Zug ist, noch Chips hat und in diesem Zug noch keinen eingesetzt hat. */
  const kannChipEinsetzen = (p: Partie<F>, spieler: number) =>
    rw.chips > 0 && spieler === amZug(p) && chipsUebrig(p, spieler) > 0 && !chipImZug(p, spieler)

  // -------------------------------------------------------------------------
  // Spielstand mit Verlauf

  const starte = (namen: readonly string[]): Spielstand<F> => ({ partie: neuePartie(namen), verlauf: [] })

  /** Trägt ein, ändert oder leert ein Kästchen und merkt sich die Änderung für „Rückgängig". */
  function aendere(s: Spielstand<F>, spieler: number, feld: F, wert: number | null): Spielstand<F> {
    const vorher = s.partie.bloecke[spieler]?.[feld] ?? null
    const partie = setzeWert(s.partie, spieler, feld, wert)
    if (vorher === wert) return s
    return { partie, verlauf: [...s.verlauf, { spieler, feld, vorher, nachher: wert }] }
  }

  /** Setzt einen Zusatzwurf-Chip ein; wirft, wenn das gerade nicht erlaubt ist. */
  function setzeChip(s: Spielstand<F>, spieler: number): Spielstand<F> {
    if (!kannChipEinsetzen(s.partie, spieler)) throw new Error('Chip ist gerade nicht möglich')
    const zug = block.belegt(s.partie.bloecke[spieler])
    const chips = s.partie.bloecke.map((_, i) => {
      const bisher = s.partie.chips?.[i] ?? []
      return i === spieler ? [...bisher, zug] : bisher
    })
    return { partie: { ...s.partie, chips }, verlauf: [...s.verlauf, { spieler, chip: true }] }
  }

  /** Nimmt die letzte Änderung zurück (Eintrag oder Chip). Ohne Verlauf bleibt alles, wie es ist. */
  function rueckgaengig(s: Spielstand<F>): Spielstand<F> {
    const letzter = s.verlauf.at(-1)
    if (!letzter) return s
    const verlauf = s.verlauf.slice(0, -1)
    if (istChipSchritt(letzter)) {
      const chips = (s.partie.chips ?? []).map((c, i) => (i === letzter.spieler ? c.slice(0, -1) : c))
      return { partie: { ...s.partie, chips }, verlauf }
    }
    return { partie: setzeWert(s.partie, letzter.spieler, letzter.feld, letzter.vorher), verlauf }
  }

  return {
    ...block,
    neuePartie,
    setzeWert,
    istPartieFertig,
    amZug,
    runde,
    kurzstatus,
    endstand,
    chipsUebrig,
    chipImZug,
    kannChipEinsetzen,
    starte,
    aendere,
    setzeChip,
    rueckgaengig,
  }
}
