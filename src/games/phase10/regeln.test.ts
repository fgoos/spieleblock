import { describe, expect, it } from 'vitest'
import {
  ausSpeicher,
  geschafft,
  istVorbei,
  kurzstatus,
  LEER_P,
  leereRunde,
  neuePartie,
  type Partie,
  PHASEN,
  phaseVon,
  plaetze,
  rueckgaengig,
  schliesseRunde,
  strafpunkte,
  zuSpeicher,
} from './regeln'

const runde = (geschafft: boolean[], punkte: number[]) => ({ geschafft, punkte })

describe('Phase 10', () => {
  it('zehn Phasen, 2 bis 6 Spieler', () => {
    expect(PHASEN).toHaveLength(10)
    expect(() => neuePartie(['A'])).toThrow()
    expect(() => neuePartie(['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toThrow()
  })

  it('geschafft → nächste Phase, sonst dieselbe; Strafpunkte summieren sich', () => {
    let p = neuePartie(['Anna', 'Ben'])
    p = schliesseRunde(p, runde([true, false], [0, 45]))
    p = schliesseRunde(p, runde([true, true], [20, 0]))
    expect([phaseVon(p, 0), phaseVon(p, 1)]).toEqual([3, 2])
    expect(strafpunkte(p)).toEqual([20, 45])
    expect(plaetze(p)).toEqual([1, 2])
    expect(kurzstatus(p)).toBe('Runde 3 · Anna vorn')
  })

  it('vorbei, sobald jemand Phase 10 schafft; bei mehreren entscheiden die Strafpunkte', () => {
    let p: Partie = neuePartie(['Anna', 'Ben', 'Cem'])
    for (let i = 0; i < 9; i++) p = schliesseRunde(p, runde([true, true, false], [0, 5, 10]))
    expect(istVorbei(p)).toBe(false)
    p = schliesseRunde(p, runde([true, true, true], [10, 0, 0]))
    expect(istVorbei(p)).toBe(true)
    expect([geschafft(p, 0), geschafft(p, 1), geschafft(p, 2)]).toEqual([10, 10, 1])
    // Anna 10, Ben 45 Strafpunkte → Anna gewinnt; Cem hinten (nur 1 Phase)
    expect(strafpunkte(p)).toEqual([10, 45, 90])
    expect(plaetze(p)).toEqual([1, 2, 3])
    expect(() => schliesseRunde(p, leereRunde(p))).toThrow('schon vorbei')
    expect(kurzstatus(p)).toBe('Partie beendet · Endstand ansehen')
  })

  it('Gleichstand in Phasen und Punkten teilt den Platz', () => {
    const p = schliesseRunde(neuePartie(['A', 'B']), runde([true, true], [5, 5]))
    expect(plaetze(p)).toEqual([1, 1])
  })

  it('Strafpunkte nur in 5er-Schritten', () => {
    const p = neuePartie(['A', 'B'])
    expect(() => schliesseRunde(p, runde([false, false], [7, 0]))).toThrow('5er-Schritten')
    expect(() => schliesseRunde(p, runde([false, false], [-5, 0]))).toThrow()
  })

  it('Rückgängig gibt die letzte Runde zum Korrigieren zurück', () => {
    const p = schliesseRunde(neuePartie(['A', 'B']), runde([true, false], [0, 30]))
    const { partie, runde: r } = rueckgaengig(p)
    expect(partie.runden).toEqual([])
    expect(r).toEqual(runde([true, false], [0, 30]))
  })
})

describe('Speichern und Laden', () => {
  it('was gespeichert wurde, kommt unverändert zurück (mit Entwurf)', () => {
    const partie = { ...schliesseRunde(neuePartie(['A', 'B']), runde([true, false], [0, 30])), id: 'p1' }
    const daten = { partie, entwurf: runde([false, true], [15, 0]), letzteNamen: ['A', 'B'] }
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(daten))))).toEqual(daten)
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(LEER_P))))).toEqual(LEER_P)
  })

  it('regelwidrige oder fremde Daten sind unbrauchbar', () => {
    const roh = (runden: unknown) => ({ version: 1, partie: { spieler: ['A', 'B'], runden }, entwurf: null, letzteNamen: [] })
    expect(ausSpeicher(roh([runde([true], [0])]))).toBeNull()
    expect(ausSpeicher(roh([runde([true, false], [3, 0])]))).toBeNull()
    expect(ausSpeicher({ version: 2, partie: null, entwurf: null, letzteNamen: [] })).toBeNull()
  })
})
