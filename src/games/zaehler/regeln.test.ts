import { describe, expect, it } from 'vitest'
import {
  ausSpeicher,
  beschreibe,
  FORMAT_VERSION,
  kurzstatus,
  LEER_Z,
  neueZaehlung,
  plaetze,
  punkte,
  rueckgaengig,
  STANDARD_SCHRITT,
  zaehle,
  zuSpeicher,
} from './regeln'

describe('Zählen', () => {
  it('beginnt bei 0 und bereinigt die Namen', () => {
    const z = neueZaehlung(['  Anna ', '', 'Ben'])
    expect(z.spieler).toEqual(['Anna', 'Spieler 2', 'Ben'])
    expect(punkte(z)).toEqual([0, 0, 0])
  })

  it('braucht 1 bis 8 Spieler', () => {
    expect(() => neueZaehlung([])).toThrow()
    expect(() => neueZaehlung(Array(9).fill('x'))).toThrow()
    expect(neueZaehlung(['Allein']).spieler).toEqual(['Allein'])
  })

  it('zählt dazu und ab, auch unter 0', () => {
    let z = neueZaehlung(['Anna', 'Ben'])
    z = zaehle(z, 0, 5)
    z = zaehle(z, 0, 5)
    z = zaehle(z, 1, 10)
    z = zaehle(z, 1, -15)
    expect(punkte(z)).toEqual([10, -5])
  })

  it('lehnt unsinnige Schritte ab', () => {
    const z = neueZaehlung(['Anna'])
    expect(() => zaehle(z, 1, 5)).toThrow()
    expect(() => zaehle(z, 0, 0)).toThrow()
    expect(() => zaehle(z, 0, 2.5)).toThrow()
    expect(() => zaehle(z, 0, 5000)).toThrow()
  })

  it('Rückgängig nimmt genau den letzten Schritt weg', () => {
    let z = zaehle(zaehle(neueZaehlung(['Anna', 'Ben']), 0, 10), 1, 50)
    expect(beschreibe(z, z.verlauf.at(-1)!)).toBe('Ben +50')
    z = rueckgaengig(z)
    expect(punkte(z)).toEqual([10, 0])
    expect(rueckgaengig(rueckgaengig(z)).verlauf).toEqual([])
    expect(beschreibe(z, { spieler: 0, wert: -5 })).toBe('Anna −5')
  })
})

describe('Plätze und Stand fürs Startmenü', () => {
  it('Gleichstand teilt sich den Platz', () => {
    let z = neueZaehlung(['Anna', 'Ben', 'Cem'])
    expect(plaetze(z)).toEqual([1, 1, 1])
    z = zaehle(zaehle(z, 0, 10), 2, 10)
    expect(plaetze(z)).toEqual([1, 3, 1])
  })

  it('nennt, wer vorn liegt', () => {
    let z = neueZaehlung(['Anna', 'Ben'])
    expect(kurzstatus(z)).toBeNull()
    z = zaehle(z, 1, 20)
    expect(kurzstatus(z)).toBe('Ben vorn · 20 Punkte')
    z = zaehle(z, 0, 20)
    expect(kurzstatus(z)).toBe('Gleichstand vorn · 20 Punkte')
    expect(kurzstatus(zaehle(neueZaehlung(['Allein']), 0, 7))).toBe('Zählt · 7 Punkte')
  })
})

describe('Speichern und Laden', () => {
  const beispiel = {
    zaehlung: zaehle(zaehle(neueZaehlung(['Anna', 'Ben']), 0, 5), 1, -10),
    letzteNamen: ['Anna', 'Ben'],
    schritt: 10,
  }

  it('was gespeichert wurde, kommt unverändert zurück', () => {
    const roh = JSON.parse(JSON.stringify(zuSpeicher(beispiel)))
    expect(roh.version).toBe(FORMAT_VERSION)
    expect(ausSpeicher(roh)).toEqual(beispiel)
    expect(ausSpeicher(JSON.parse(JSON.stringify(zuSpeicher(LEER_Z))))).toEqual(LEER_Z)
  })

  it('beschädigte oder fremde Daten sind unbrauchbar', () => {
    const gut = zuSpeicher(beispiel)
    expect(ausSpeicher(null)).toBeNull()
    expect(ausSpeicher({ ...gut, version: 99 })).toBeNull()
    expect(ausSpeicher({ ...gut, zaehlung: { spieler: [], verlauf: [] } })).toBeNull()
    expect(ausSpeicher({ ...gut, zaehlung: { spieler: ['Anna'], verlauf: [{ spieler: 1, wert: 5 }] } })).toBeNull()
    expect(ausSpeicher({ ...gut, zaehlung: { spieler: ['Anna'], verlauf: [{ spieler: 0, wert: 0 }] } })).toBeNull()
    expect(ausSpeicher({ ...gut, zaehlung: { spieler: [' '], verlauf: [] } })).toBeNull()
  })

  it('unbekannte Schrittweite fällt auf den Standard zurück, kaputte Namensliste auf leer', () => {
    const d = ausSpeicher({ ...zuSpeicher(beispiel), schritt: 7, letzteNamen: 'kaputt' })
    expect(d?.schritt).toBe(STANDARD_SCHRITT)
    expect(d?.letzteNamen).toEqual([])
    expect(d?.zaehlung).toEqual(beispiel.zaehlung)
  })
})
