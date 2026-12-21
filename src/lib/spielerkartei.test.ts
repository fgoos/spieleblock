import { describe, expect, it } from 'vitest'
import {
  aendere,
  ausSpeicher,
  entferne,
  ergaenze,
  finde,
  fuegeHinzu,
  initiale,
  type Kartei,
  MAX_KARTEI,
  nachZuletzt,
  SPIELERFARBEN,
  zuSpeicher,
} from './spielerkartei'

let zaehler = 0
const neueId = () => `id${++zaehler}`

/** WCAG-Kontrast zweier Hex-Farben */
function kontrast(a: string, b: string) {
  const l = (h: string) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hell, dunkel] = [l(a), l(b)].sort((x, y) => y - x)
  return (hell + 0.05) / (dunkel + 0.05)
}

describe('Spielerkartei', () => {
  it('nimmt neue Namen auf, mit verschiedenen Farben, ohne Platzhalter', () => {
    const k = ergaenze([], ['Anna', 'Ben', 'Spieler 3'], 1000, neueId)
    expect(k.map((s) => s.name)).toEqual(['Anna', 'Ben'])
    expect(k[0].farbe).not.toBe(k[1].farbe)
    expect(k.every((s) => s.symbol === null && s.zuletzt === 1000)).toBe(true)
  })

  it('erkennt bekannte Namen unabhängig von Groß-/Kleinschreibung und merkt „zuletzt"', () => {
    let k = ergaenze([], ['Anna', 'Ben'], 1000, neueId)
    k = ergaenze(k, ['anna', 'Cem'], 2000, neueId)
    expect(k.map((s) => [s.name, s.zuletzt])).toEqual([
      ['Anna', 2000],
      ['Ben', 1000],
      ['Cem', 2000],
    ])
    expect(nachZuletzt(k).map((s) => s.name)).toEqual(['Anna', 'Cem', 'Ben'])
    expect(finde(k, ' ANNA ')?.name).toBe('Anna')
  })

  it('umbenennen, Farbe und Symbol ändern; doppelte oder leere Namen werden abgelehnt', () => {
    let k = ergaenze([], ['Anna', 'Ben'], 1, neueId)
    const ben = k[1].id
    k = aendere(k, ben, { name: '  Benjamin ', farbe: 'pink', symbol: '🦊' })
    expect(finde(k, 'Benjamin')).toMatchObject({ farbe: 'pink', symbol: '🦊' })
    expect(() => aendere(k, ben, { name: 'anna' })).toThrow('„anna" gibt es schon.')
    expect(() => aendere(k, ben, { name: '   ' })).toThrow('Bitte einen Namen eingeben.')
    expect(() => aendere(k, ben, { symbol: '💣' })).toThrow()
    // den eigenen Namen nur anders schreiben ist erlaubt
    expect(finde(aendere(k, ben, { name: 'BENJAMIN' }), 'benjamin')?.name).toBe('BENJAMIN')
  })

  it('von Hand hinzufügen und entfernen', () => {
    let k: Kartei = fuegeHinzu([], 'Dora', 5, neueId)
    expect(() => fuegeHinzu(k, 'dora', 6, neueId)).toThrow()
    k = entferne(k, k[0].id)
    expect(k).toEqual([])
  })

  it('höchstens MAX_KARTEI Spieler', () => {
    const viele = ergaenze([], Array.from({ length: MAX_KARTEI + 5 }, (_, i) => `N${i}`), 1, neueId)
    expect(viele).toHaveLength(MAX_KARTEI)
  })

  it('Anfangsbuchstabe auch bei Umlaut und Emoji', () => {
    expect(initiale('ülla')).toBe('Ü')
    expect(initiale('🎲 Würfel')).toBe('🎲')
  })

  it('weiße Schrift auf jeder Spielerfarbe ≥ 4,5 : 1', () => {
    for (const [name, farbe] of Object.entries(SPIELERFARBEN)) {
      expect(kontrast('#ffffff', farbe), name).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('Speichern und Laden', () => {
  it('was gespeichert wurde, kommt unverändert zurück', () => {
    const roh0 = ergaenze([], ['Anna', 'Ben'], 7, neueId)
    const k = aendere(roh0, roh0[0].id, { symbol: '⭐' })
    const roh = JSON.parse(JSON.stringify(zuSpeicher(k)))
    expect(ausSpeicher(roh)).toEqual(k)
  })

  it('fremde Version ist unbrauchbar; kaputte Einträge fallen einzeln weg', () => {
    expect(ausSpeicher({ version: 99, spieler: [] })).toBeNull()
    expect(ausSpeicher(null)).toBeNull()
    const roh = {
      version: 1,
      spieler: [
        { id: 'a', name: 'Anna', farbe: 'rot', symbol: null, zuletzt: 1 },
        { id: 'b', name: 'anna', farbe: 'blau', symbol: null, zuletzt: 1 },
        { id: 'c', name: 'Cem', farbe: 'lila', symbol: null, zuletzt: 1 },
        { id: 'd', name: 'Dora', farbe: 'gruen', symbol: '💣', zuletzt: 'gestern' },
        'kaputt',
      ],
    }
    expect(ausSpeicher(roh)).toEqual([
      { id: 'a', name: 'Anna', farbe: 'rot', symbol: null, zuletzt: 1 },
      { id: 'd', name: 'Dora', farbe: 'gruen', symbol: null, zuletzt: 0 },
    ])
  })
})
