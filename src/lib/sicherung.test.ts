import { describe, expect, it } from 'vitest'
import { dateiname, erstelleSicherung, fuehreZusammen, liesSicherung, type Sicherung, SICHERUNG_VERSION } from './sicherung'
import type { Karteispieler } from './spielerkartei'
import { ergebnis, type Eintrag } from './verlauf'

const spieler = (id: string, name: string, farbe: Karteispieler['farbe'] = 'rot'): Karteispieler => ({
  id,
  name,
  farbe,
  symbol: null,
  zuletzt: 1,
})
const eintrag = (id: string, datum: number, namen: string[], punkte: number[]): Eintrag => ({
  id,
  spiel: 'zaehler',
  datum,
  wenigerGewinnt: false,
  spieler: ergebnis(namen, punkte),
})

const handyA: Sicherung = {
  spieler: [spieler('a', 'Anna', 'gruen'), spieler('b', 'Ben', 'blau')],
  verlauf: [eintrag('p1', 100, ['Anna', 'Ben'], [10, 5]), eintrag('p2', 300, ['Anna', 'Ben'], [3, 8])],
}

describe('Sicherung schreiben und lesen', () => {
  it('was gesichert wurde, kommt unverändert zurück', () => {
    const text = JSON.stringify(erstelleSicherung(handyA.spieler, handyA.verlauf, new Date(2026, 11, 21, 18, 30)))
    expect(liesSicherung(text)).toEqual(handyA)
    expect(JSON.parse(text).version).toBe(SICHERUNG_VERSION)
  })

  it('Sicherungen aus der App unter ihrem früheren Namen (Punktsieg) lassen sich einlesen', () => {
    const alt = { ...erstelleSicherung(handyA.spieler, handyA.verlauf, new Date(2026, 11, 21)), art: 'punktsieg-sicherung' }
    expect(liesSicherung(JSON.stringify(alt))).toEqual(handyA)
  })

  it('Dateiname mit Datum', () => {
    expect(dateiname(new Date(2026, 0, 5))).toBe('spieleblock-sicherung-2026-01-05.json')
  })

  it('fremde, kaputte oder zu neue Dateien werden mit verständlicher Meldung abgelehnt', () => {
    expect(() => liesSicherung('kein json')).toThrow('keine Sicherungsdatei')
    expect(() => liesSicherung('{"art":"etwas anderes"}')).toThrow('keine Sicherungsdatei')
    expect(() => liesSicherung('{"art":"spieleblock-sicherung","version":99}')).toThrow('anderen App-Version')
    expect(() => liesSicherung('{"art":"spieleblock-sicherung","version":1,"spieler":"x","verlauf":[]}')).toThrow('beschädigt')
  })
})

describe('Zusammenführen', () => {
  it('auf leerem Handy: alles kommt an, identisch', () => {
    const z = fuehreZusammen({ spieler: [], verlauf: [] }, handyA)
    expect([z.spieler, z.verlauf]).toEqual([handyA.spieler, handyA.verlauf])
    expect([z.neueSpieler, z.neuePartien]).toEqual([2, 2])
  })

  it('zweimal einlesen ändert nichts mehr', () => {
    const einmal = fuehreZusammen({ spieler: [], verlauf: [] }, handyA)
    const zweimal = fuehreZusammen(einmal, handyA)
    expect([zweimal.spieler, zweimal.verlauf]).toEqual([einmal.spieler, einmal.verlauf])
    expect([zweimal.neueSpieler, zweimal.neuePartien]).toEqual([0, 0])
  })

  it('vorhandene Spieler behalten ihre Farbe; Partien beider Handys nach Datum', () => {
    const handyB: Sicherung = {
      spieler: [spieler('x', 'anna', 'pink'), spieler('c', 'Cem')],
      verlauf: [eintrag('p9', 200, ['Anna', 'Cem'], [7, 9])],
    }
    const z = fuehreZusammen(handyB, handyA)
    expect(z.spieler.map((s) => [s.name, s.farbe])).toEqual([
      ['anna', 'pink'],
      ['Cem', 'rot'],
      ['Ben', 'blau'],
    ])
    expect(z.verlauf.map((e) => e.id)).toEqual(['p1', 'p9', 'p2'])
    expect([z.neueSpieler, z.neuePartien]).toEqual([1, 2])
  })
})
