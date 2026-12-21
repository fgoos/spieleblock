import { describe, expect, it } from 'vitest'
import { ausSpeicher, bestenliste, eintraegeVon, entferne, ergebnis, MAX_EINTRAEGE, trageEin, type Verlauf, zuSpeicher } from './verlauf'

const partie = (id: string, namen: string[], punkte: number[], wenigerGewinnt = false) => ({
  id,
  spiel: 'zaehler',
  wenigerGewinnt,
  spieler: ergebnis(namen, punkte, wenigerGewinnt),
})

describe('Ergebnis einer Partie', () => {
  it('Plätze wie in der Rangliste, Gleichstand teilt', () => {
    expect(ergebnis(['Anna', 'Ben', 'Cem'], [20, 30, 20]).map((s) => s.platz)).toEqual([2, 1, 2])
    expect(ergebnis(['Anna', 'Ben'], [5, 9], true).map((s) => s.platz)).toEqual([1, 2])
  })
})

describe('Verlauf', () => {
  it('trägt ein; dieselbe Partie wird aktualisiert, ihr Datum bleibt', () => {
    let v: Verlauf = trageEin([], partie('p1', ['Anna', 'Ben'], [10, 5]), 1000)
    v = trageEin(v, partie('p1', ['Anna', 'Ben'], [11, 5]), 2000)
    expect(v).toHaveLength(1)
    expect(v[0].datum).toBe(1000)
    expect(v[0].spieler[0].punkte).toBe(11)
  })

  it('entfernt eine Partie, die per Rückgängig wieder offen ist', () => {
    const v = trageEin(trageEin([], partie('p1', ['A'], [1]), 1), partie('p2', ['A'], [2]), 2)
    expect(entferne(v, 'p1').map((e) => e.id)).toEqual(['p2'])
    expect(entferne(v, 'gibtsnicht')).toBe(v)
  })

  it('neueste zuerst, je Spiel getrennt', () => {
    let v: Verlauf = trageEin([], partie('a', ['A'], [1]), 1)
    v = trageEin(v, { ...partie('b', ['A'], [2]), spiel: 'k' }, 2)
    v = trageEin(v, partie('c', ['A'], [3]), 3)
    expect(eintraegeVon(v, 'zaehler').map((e) => e.id)).toEqual(['c', 'a'])
  })

  it('hält höchstens MAX_EINTRAEGE, die ältesten fallen weg', () => {
    let v: Verlauf = []
    for (let i = 0; i < MAX_EINTRAEGE + 3; i++) v = trageEin(v, partie(`p${i}`, ['A'], [i]), i)
    expect(v).toHaveLength(MAX_EINTRAEGE)
    expect(v[0].id).toBe('p3')
  })
})

describe('Bestenliste', () => {
  it('drei Partien wie von Hand gerechnet', () => {
    // Anna 20/5/12, Ben 15/30/12 → Anna: 1 Sieg (P1) + Gleichstand P3 = 2 Siege, Schnitt 37/3, Rekord 20
    //                              Ben: Sieg P2 + Gleichstand P3 = 2 Siege, Schnitt 57/3, Rekord 30
    let v: Verlauf = []
    v = trageEin(v, partie('p1', ['Anna', 'Ben'], [20, 15]), 1)
    v = trageEin(v, partie('p2', ['Anna', 'Ben'], [5, 30]), 2)
    v = trageEin(v, partie('p3', ['Anna', 'Ben'], [12, 12]), 3)
    expect(bestenliste(v)).toEqual([
      { name: 'Ben', partien: 3, siege: 2, schnitt: 19, rekord: 30 },
      { name: 'Anna', partien: 3, siege: 2, schnitt: 37 / 3, rekord: 20 },
    ])
  })

  it('allein gespielt: keine Siege; andere Schreibweise zählt zusammen (neueste gewinnt)', () => {
    let v: Verlauf = trageEin([], partie('p1', ['anna'], [10]), 1)
    v = trageEin(v, partie('p2', ['Anna'], [30]), 2)
    expect(bestenliste(v)).toEqual([{ name: 'Anna', partien: 2, siege: null, schnitt: 20, rekord: 30 }])
  })

  it('„wenigste gewinnen": Rekord ist die niedrigste Punktzahl, kleiner Schnitt vorn', () => {
    let v: Verlauf = trageEin([], partie('p1', ['Anna', 'Ben'], [40, 25], true), 1)
    v = trageEin(v, partie('p2', ['Anna', 'Ben'], [10, 60], true), 2)
    expect(bestenliste(v).map((b) => [b.name, b.siege, b.rekord])).toEqual([
      ['Anna', 1, 10],
      ['Ben', 1, 25],
    ])
  })
})

describe('Speichern und Laden', () => {
  it('was gespeichert wurde, kommt unverändert zurück; kaputte Einträge fallen weg', () => {
    const v = trageEin([], partie('p1', ['Anna', 'Ben'], [3, 4]), 7)
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(v))))).toEqual(v)
    expect(ausSpeicher({ version: 2, eintraege: [] })).toBeNull()
    expect(ausSpeicher({ version: 1, eintraege: [...v, { id: 'x' }, 'kaputt', v[0]] })).toEqual(v)
  })
})
