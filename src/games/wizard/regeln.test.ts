import { describe, expect, it } from 'vitest'
import {
  ausSpeicher,
  geber,
  kurzstatus,
  LEER_W,
  naechsterSchritt,
  neuePartie,
  type Partie,
  punkte,
  rueckgaengig,
  rundenpunkte,
  rundenzahl,
  sageAn,
  zaehleStiche,
  zuSpeicher,
} from './regeln'

/** Runden der Reihe nach spielen: je Runde [Ansagen, Stiche]. */
function spiele(namen: string[], runden: [number[], number[]][]): Partie {
  let p = neuePartie(namen)
  for (const [a, s] of runden) p = zaehleStiche(sageAn(p, a), s)
  return p
}

describe('Wertung', () => {
  it('richtig: 20 + 10 je Stich; daneben: −10 je Stich Abstand', () => {
    expect(rundenpunkte(0, 0)).toBe(20)
    expect(rundenpunkte(2, 2)).toBe(40)
    expect(rundenpunkte(1, 3)).toBe(-20)
    expect(rundenpunkte(3, 0)).toBe(-30)
  })

  it('Rundenzahl = 60 Karten / Spieler', () => {
    expect([3, 4, 5, 6].map(rundenzahl)).toEqual([20, 15, 12, 10])
  })

  it('drei Runden zu dritt wie von Hand gerechnet', () => {
    // R1 (1 Karte): Anna sagt 1, holt 1 → 30; Ben 0/0 → 20; Cem 0/0 → 20
    // R2 (2 Karten): Anna 1/0 → −10; Ben 1/1 → 30; Cem 0/1 → −10
    // R3 (3 Karten): Anna 2/2 → 40; Ben 0/1 → −10; Cem 1/0 → −10
    const p = spiele(
      ['Anna', 'Ben', 'Cem'],
      [
        [[1, 0, 0], [1, 0, 0]],
        [[1, 1, 0], [0, 1, 1]],
        [[2, 0, 1], [2, 1, 0]],
      ],
    )
    expect(punkte(p)).toEqual([60, 40, 0])
  })
})

describe('Ablauf', () => {
  it('erst Ansagen, dann Stiche, Runde für Runde bis zum Ende', () => {
    let p = neuePartie(['A', 'B', 'C'])
    expect(naechsterSchritt(p)).toEqual({ art: 'ansagen', runde: 1 })
    p = sageAn(p, [0, 1, 0])
    expect(naechsterSchritt(p)).toEqual({ art: 'stiche', runde: 1 })
    expect(kurzstatus(p)).toBe('Runde 1 von 20 · Stiche zählen')
    p = zaehleStiche(p, [0, 1, 0])
    expect(naechsterSchritt(p)).toEqual({ art: 'ansagen', runde: 2 })
    for (let r = 2; r <= 20; r++) p = zaehleStiche(sageAn(p, [0, 0, 0]), [r, 0, 0])
    expect(naechsterSchritt(p)).toEqual({ art: 'ende' })
    expect(kurzstatus(p)).toBe('Partie beendet · Endstand ansehen')
  })

  it('Stiche müssen zusammen die Kartenzahl ergeben; Ansagen höchstens so viele wie Karten', () => {
    const p = sageAn(neuePartie(['A', 'B', 'C']), [1, 0, 0])
    expect(() => zaehleStiche(p, [1, 1, 0])).toThrow('Zusammen gibt es 1 Stiche')
    expect(() => sageAn(neuePartie(['A', 'B', 'C']), [2, 0, 0])).toThrow()
    expect(() => sageAn(p, [0, 0, 0])).toThrow('keine Ansagen')
  })

  it('3 bis 6 Spieler', () => {
    expect(() => neuePartie(['A', 'B'])).toThrow()
    expect(() => neuePartie(['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toThrow()
  })

  it('Rückgängig: erst die Stiche wieder öffnen, dann die Ansagen zurücknehmen', () => {
    const p = spiele(['A', 'B', 'C'], [[[1, 0, 0], [1, 0, 0]]])
    const offen = rueckgaengig(p)
    expect(naechsterSchritt(offen)).toEqual({ art: 'stiche', runde: 1 })
    expect(punkte(offen)).toEqual([0, 0, 0])
    expect(naechsterSchritt(rueckgaengig(offen))).toEqual({ art: 'ansagen', runde: 1 })
    expect(rueckgaengig(neuePartie(['A', 'B', 'C'])).runden).toEqual([])
  })

  it('Geber reihum', () => {
    const p = neuePartie(['A', 'B', 'C'])
    expect([1, 2, 3, 4].map((r) => geber(p, r))).toEqual([0, 1, 2, 0])
  })
})

describe('Speichern und Laden', () => {
  it('was gespeichert wurde, kommt unverändert zurück', () => {
    const daten = { partie: { ...sageAn(spiele(['A', 'B', 'C'], [[[1, 0, 0], [0, 1, 0]]]), [0, 2, 0]), id: 'x1' }, letzteNamen: ['A', 'B', 'C'] }
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(daten))))).toEqual(daten)
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(LEER_W))))).toEqual(LEER_W)
  })

  it('regelwidrige oder fremde Daten sind unbrauchbar', () => {
    const roh = (runden: unknown) => ({ version: 1, partie: { spieler: ['A', 'B', 'C'], runden }, letzteNamen: [] })
    expect(ausSpeicher(roh([{ ansagen: [1, 0, 0], stiche: [1, 1, 0] }]))).toBeNull()
    expect(ausSpeicher(roh([{ ansagen: [5, 0, 0], stiche: null }]))).toBeNull()
    expect(ausSpeicher({ version: 9, partie: null, letzteNamen: [] })).toBeNull()
  })
})
