import { describe, expect, it } from 'vitest'
import {
  ausSpeicher,
  FORMAT_VERSION,
  kurzstatus,
  LEER_L,
  loescheRunde,
  MAX_RUNDEN,
  naechstesLeeres,
  neueListe,
  neueRunde,
  plaetze,
  setze,
  summen,
  zuSpeicher,
  type Liste,
} from './regeln'

/** Liste aus Zahlenreihen bauen: je Runde die Punkte aller Spieler. */
function mit(namen: string[], runden: (number | null)[][]): Liste {
  let l = neueListe(namen)
  runden.forEach((r, i) => {
    if (i > 0) l = neueRunde(l)
    r.forEach((w, s) => (l = setze(l, i, s, w)))
  })
  return l
}

describe('Rundenliste', () => {
  it('beginnt mit einer leeren Runde und bereinigten Namen', () => {
    const l = neueListe([' Anna ', ''])
    expect(l.spieler).toEqual(['Anna', 'Spieler 2'])
    expect(l.runden).toEqual([[null, null]])
    expect(summen(l)).toEqual([0, 0])
  })

  it('5 Runden: Summen wie von Hand gerechnet (auch mit Minus)', () => {
    // Anna: 12 + 0 − 5 + 30 + 7 = 44; Ben: 8 + 25 + 10 − 3 + 0 = 40; Cem: 20 + 15 + 0 + 4 + 9 = 48
    const l = mit(
      ['Anna', 'Ben', 'Cem'],
      [
        [12, 8, 20],
        [0, 25, 15],
        [-5, 10, 0],
        [30, -3, 4],
        [7, 0, 9],
      ],
    )
    expect(summen(l)).toEqual([44, 40, 48])
    expect(plaetze(l, false)).toEqual([2, 3, 1])
    expect(plaetze(l, true)).toEqual([2, 1, 3])
  })

  it('ändern, leeren und leere Felder zählen 0', () => {
    let l = mit(['Anna', 'Ben'], [[10, 20]])
    l = setze(l, 0, 0, 15)
    l = setze(l, 0, 1, null)
    expect(summen(l)).toEqual([15, 0])
  })

  it('lehnt Unsinn ab', () => {
    const l = neueListe(['Anna'])
    expect(() => setze(l, 1, 0, 5)).toThrow()
    expect(() => setze(l, 0, 1, 5)).toThrow()
    expect(() => setze(l, 0, 0, 2.5)).toThrow()
    expect(() => setze(l, 0, 0, 100_000)).toThrow()
    expect(() => neueListe([])).toThrow()
  })

  it('Runde löschen; die letzte verbleibende wird nur geleert', () => {
    let l = mit(['Anna', 'Ben'], [[1, 2], [3, 4], [5, 6]])
    l = loescheRunde(l, 1)
    expect(l.runden).toEqual([[1, 2], [5, 6]])
    expect(summen(l)).toEqual([6, 8])
    l = loescheRunde(loescheRunde(l, 0), 0)
    expect(l.runden).toEqual([[null, null]])
  })

  it('höchstens MAX_RUNDEN Runden', () => {
    let l = neueListe(['Anna'])
    for (let i = 1; i < MAX_RUNDEN; i++) l = neueRunde(l)
    expect(() => neueRunde(l)).toThrow()
  })

  it('springt zum nächsten leeren Feld derselben Runde', () => {
    const l = mit(['Anna', 'Ben', 'Cem'], [[5, 7, null]])
    expect(naechstesLeeres(l, 0, 0)).toBe(2)
    expect(naechstesLeeres(l, 0, 2)).toBeNull()
  })

  it('Stand fürs Startmenü', () => {
    expect(kurzstatus(neueListe(['Anna', 'Ben']), false)).toBeNull()
    const l = mit(['Anna', 'Ben'], [[10, 4], [null, null]])
    expect(kurzstatus(l, false)).toBe('Runde 2 · Anna vorn')
    expect(kurzstatus(l, true)).toBe('Runde 2 · Ben vorn')
    expect(kurzstatus(mit(['Anna', 'Ben'], [[5, 5]]), false)).toBe('Runde 1 · Gleichstand vorn')
    expect(kurzstatus(mit(['Allein'], [[7]]), false)).toBe('Runde 1 · 7 Punkte')
  })
})

describe('Speichern und Laden', () => {
  const beispiel = { liste: mit(['Anna', 'Ben'], [[10, null], [-3, 8]]), letzteNamen: ['Anna', 'Ben'], wenigerGewinnt: true }

  it('was gespeichert wurde, kommt unverändert zurück', () => {
    const roh = JSON.parse(JSON.stringify(zuSpeicher(beispiel)))
    expect(roh.version).toBe(FORMAT_VERSION)
    expect(ausSpeicher(roh)).toEqual(beispiel)
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(LEER_L))))).toEqual(LEER_L)
  })

  it('beschädigte oder fremde Daten sind unbrauchbar', () => {
    const gut = zuSpeicher(beispiel)
    expect(ausSpeicher(undefined)).toBeNull()
    expect(ausSpeicher({ ...gut, version: 2 })).toBeNull()
    expect(ausSpeicher({ ...gut, liste: { spieler: ['Anna'], runden: [] } })).toBeNull()
    expect(ausSpeicher({ ...gut, liste: { spieler: ['Anna'], runden: [[1, 2]] } })).toBeNull()
    expect(ausSpeicher({ ...gut, liste: { spieler: ['Anna'], runden: [['5']] } })).toBeNull()
    expect(ausSpeicher({ ...gut, liste: { spieler: ['Anna'], runden: [[1.5]] } })).toBeNull()
  })

  it('fehlende Angabe „wenigerGewinnt" heißt: meiste Punkte gewinnen', () => {
    const { wenigerGewinnt: _, ...ohne } = zuSpeicher(beispiel)
    expect(ausSpeicher(ohne)?.wenigerGewinnt).toBe(false)
  })
})
