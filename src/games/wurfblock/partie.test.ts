// Partie-Logik des Würfelblocks, geprüft am Regelwerk von Kniffel (Chips: siehe kx/).
import { describe, expect, it } from 'vitest'
import { ERWARTET_1, ERWARTET_2, SPIELER_1, SPIELER_2 } from '../k/beispielpartie'
import { bonus, type FeldId, gesamt, KNIFFEL, summeOben, summeUnten } from '../k/regeln'
import { bereinigeName, MAX_SPIELER, partieLogik, type Spielstand } from './partie'

type SpielstandK = Spielstand<FeldId>
const { aendere, amZug, endstand, istPartieFertig, kurzstatus, neuePartie, rueckgaengig, runde, setzeWert, starte } =
  partieLogik(KNIFFEL)

describe('Neue Partie', () => {
  it('legt je Spieler einen leeren Block an', () => {
    const p = neuePartie(['Rot', 'Blau', 'Grün'])
    expect(p.spieler).toEqual(['Rot', 'Blau', 'Grün'])
    expect(p.bloecke).toEqual([{}, {}, {}])
  })

  it('bereinigt Namen: leer → „Spieler n", Leerzeichen, Länge', () => {
    expect(neuePartie(['  ', 'Blau']).spieler).toEqual(['Spieler 1', 'Blau'])
    expect(bereinigeName('  Rot   und  Blau ', 0)).toBe('Rot und Blau')
    expect(bereinigeName('x'.repeat(30), 0)).toBe('x'.repeat(20))
    // Emoji werden nicht mitten im Zeichen abgeschnitten
    expect(bereinigeName('🎲'.repeat(25), 0)).toBe('🎲'.repeat(20))
  })

  it(`erlaubt 1 bis ${MAX_SPIELER} Spieler`, () => {
    expect(neuePartie(['Allein']).spieler).toHaveLength(1)
    expect(neuePartie(Array(MAX_SPIELER).fill('')).spieler).toHaveLength(MAX_SPIELER)
    expect(() => neuePartie([])).toThrow('1 bis')
    expect(() => neuePartie(Array(MAX_SPIELER + 1).fill(''))).toThrow('1 bis')
  })
})

describe('Felder setzen, ändern, leeren', () => {
  const p = neuePartie(['Rot', 'Blau'])

  it('trägt beim richtigen Spieler ein und lässt den alten Stand unverändert', () => {
    const neu = setzeWert(p, 1, 'fullHouse', 25)
    expect(neu.bloecke).toEqual([{}, { fullHouse: 25 }])
    expect(p.bloecke).toEqual([{}, {}])
  })

  it('ändert einen belegten Wert (Korrektur) und leert ihn wieder', () => {
    const a = setzeWert(p, 0, 'dreier', 9)
    const b = setzeWert(a, 0, 'dreier', 12)
    expect(b.bloecke[0]).toEqual({ dreier: 12 })
    expect(setzeWert(b, 0, 'dreier', null).bloecke[0]).toEqual({})
  })

  it('lehnt unmögliche Werte und unbekannte Spieler ab', () => {
    expect(() => setzeWert(p, 0, 'fullHouse', 20)).toThrow('nicht möglich')
    expect(() => setzeWert(setzeWert(p, 0, 'dreier', 9), 0, 'dreier', 10)).toThrow('nicht möglich')
    expect(() => setzeWert(p, 2, 'chance', 20)).toThrow('gibt es')
    expect(() => setzeWert(p, -1, 'chance', 20)).toThrow('gibt es')
  })
})

describe('Wer ist am Zug?', () => {
  it('reihum, abgeleitet aus den belegten Feldern', () => {
    let p = neuePartie(['Rot', 'Blau', 'Grün'])
    expect(amZug(p)).toBe(0)
    p = setzeWert(p, 0, 'chance', 20)
    expect(amZug(p)).toBe(1)
    p = setzeWert(p, 1, 'chance', 20)
    expect(amZug(p)).toBe(2)
    p = setzeWert(p, 2, 'chance', 20)
    expect(amZug(p)).toBe(0)
  })

  it('wer zurückliegt, ist dran, auch wenn außer der Reihe eingetragen wurde', () => {
    let p = neuePartie(['Rot', 'Blau', 'Grün'])
    p = setzeWert(p, 0, 'chance', 20)
    p = setzeWert(p, 2, 'chance', 20)
    expect(amZug(p)).toBe(1)
  })

  it('niemand, wenn alle fertig sind', () => {
    let p = neuePartie(['Allein'])
    for (const [feld, wert] of SPIELER_1) p = setzeWert(p, 0, feld, wert)
    expect(istPartieFertig(p)).toBe(true)
    expect(amZug(p)).toBeNull()
  })
})

describe('Kurzstatus für das Startmenü', () => {
  it('nennt Runde und wer dran ist', () => {
    let p = neuePartie(['Rot', 'Blau'])
    expect(kurzstatus(p)).toBe('Runde 1 von 13 · Rot ist dran')
    p = setzeWert(p, 0, 'chance', 20)
    expect(kurzstatus(p)).toBe('Runde 1 von 13 · Blau ist dran')
    p = setzeWert(p, 1, 'chance', 20)
    expect(kurzstatus(p)).toBe('Runde 2 von 13 · Rot ist dran')
  })

  it('Runde zählt erst weiter, wenn alle eingetragen haben; fertig = null', () => {
    let p = neuePartie(['Rot', 'Blau'])
    expect(runde(p)).toBe(1)
    p = setzeWert(p, 0, 'chance', 20)
    expect(runde(p)).toBe(1)
    p = setzeWert(p, 1, 'chance', 20)
    expect(runde(p)).toBe(2)
    let allein = neuePartie(['Rot'])
    for (const [feld, wert] of SPIELER_1) allein = setzeWert(allein, 0, feld, wert)
    expect(runde(allein)).toBeNull()
  })

  it('allein ohne „ist dran"; am Ende der Hinweis auf den Endstand', () => {
    let p = neuePartie(['Rot'])
    expect(kurzstatus(p)).toBe('Runde 1 von 13')
    for (const [feld, wert] of SPIELER_1) p = setzeWert(p, 0, feld, wert)
    expect(kurzstatus(p)).toBe('Partie beendet · Endstand ansehen')
  })
})

describe('Endstand', () => {
  it('sortiert nach Punkten und teilt Plätze bei Gleichstand', () => {
    let p = neuePartie(['Rot', 'Blau', 'Grün'])
    p = setzeWert(p, 0, 'chance', 20)
    p = setzeWert(p, 1, 'chance', 25)
    p = setzeWert(p, 2, 'chance', 20)
    expect(endstand(p).map((e) => [e.platz, e.name, e.punkte])).toEqual([
      [1, 'Blau', 25],
      [2, 'Rot', 20],
      [2, 'Grün', 20],
    ])
  })
})

describe('Verlauf und Rückgängig', () => {
  it('merkt sich jede Änderung mit altem und neuem Wert', () => {
    let s = starte(['Rot', 'Blau'])
    s = aendere(s, 0, 'dreier', 9)
    s = aendere(s, 0, 'dreier', 12)
    s = aendere(s, 0, 'dreier', null)
    expect(s.verlauf).toEqual([
      { spieler: 0, feld: 'dreier', vorher: null, nachher: 9 },
      { spieler: 0, feld: 'dreier', vorher: 9, nachher: 12 },
      { spieler: 0, feld: 'dreier', vorher: 12, nachher: null },
    ])
  })

  it('denselben Wert noch mal setzen ist keine Änderung', () => {
    const s = aendere(starte(['Rot']), 0, 'chance', 20)
    expect(aendere(s, 0, 'chance', 20)).toBe(s)
    const leer = starte(['Rot'])
    expect(aendere(leer, 0, 'chance', null)).toBe(leer)
  })

  it('nimmt Eintragen, Ändern und Leeren genau zurück', () => {
    const s0 = starte(['Rot', 'Blau'])
    const s1 = aendere(s0, 1, 'dreier', 9)
    const s2 = aendere(s1, 1, 'dreier', 12)
    const s3 = aendere(s2, 1, 'dreier', null)
    expect(rueckgaengig(s3)).toEqual(s2)
    expect(rueckgaengig(rueckgaengig(s3))).toEqual(s1)
    expect(rueckgaengig(rueckgaengig(rueckgaengig(s3)))).toEqual(s0)
  })

  it('ohne Verlauf passiert nichts', () => {
    const s = starte(['Rot'])
    expect(rueckgaengig(s)).toBe(s)
  })
})

describe('Beispielpartie zu zweit, im Wechsel gespielt', () => {
  // Abwechselnd wie am Tisch: Rot, Blau, Rot, Blau …
  const zuege = SPIELER_1.flatMap((zug, i) => [
    [0, zug],
    [1, SPIELER_2[i]],
  ] as const)

  it('der Zug wechselt jedes Mal, und am Ende stimmen die Handrechnungen', () => {
    let s: SpielstandK = starte(['Rot', 'Blau'])
    for (const [spieler, [feld, wert]] of zuege) {
      expect(amZug(s.partie)).toBe(spieler)
      s = aendere(s, spieler, feld, wert)
    }
    expect(istPartieFertig(s.partie)).toBe(true)
    const [rot, blau] = s.partie.bloecke
    expect([summeOben(rot), bonus(rot), summeUnten(rot), gesamt(rot)]).toEqual(ERWARTET_1)
    expect([summeOben(blau), bonus(blau), summeUnten(blau), gesamt(blau)]).toEqual(ERWARTET_2)
    expect(endstand(s.partie).map((e) => [e.platz, e.name, e.punkte])).toEqual([
      [1, 'Rot', 288],
      [2, 'Blau', 189],
    ])
  })

  it('alles rückgängig führt zurück zum leeren Block', () => {
    let s: SpielstandK = starte(['Rot', 'Blau'])
    for (const [spieler, [feld, wert]] of zuege) s = aendere(s, spieler, feld, wert)
    expect(s.verlauf).toHaveLength(26)
    for (let i = 0; i < 26; i++) s = rueckgaengig(s)
    expect(s).toEqual(starte(['Rot', 'Blau']))
  })
})
