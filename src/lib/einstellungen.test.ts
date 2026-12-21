import { describe, expect, it } from 'vitest'
import {
  FARBSCHEMATA,
  leseEinstellungen,
  SPALTEN_OHNE_WISCHEN,
  STANDARD,
  TEXTGROESSE_PROZENT,
  TEXTGROESSEN,
  wirksamesSchema,
} from './einstellungen'

describe('leseEinstellungen', () => {
  it('nichts gespeichert: Standard (wie Handy, normale Schrift)', () => {
    expect(leseEinstellungen(null)).toEqual(STANDARD)
    expect(STANDARD).toEqual({ farbschema: 'system', textgroesse: 'normal' })
  })

  it('liest gültige Werte', () => {
    for (const farbschema of FARBSCHEMATA) {
      for (const textgroesse of TEXTGROESSEN) {
        expect(leseEinstellungen(JSON.stringify({ farbschema, textgroesse }))).toEqual({ farbschema, textgroesse })
      }
    }
  })

  it('kaputter Text oder falscher Typ: Standard', () => {
    for (const text of ['', '{', 'null', '42', '"dunkel"', '[]']) {
      expect(leseEinstellungen(text)).toEqual(STANDARD)
    }
  })

  it('ein unbrauchbarer Wert kostet nicht den anderen', () => {
    expect(leseEinstellungen('{"farbschema":"lila","textgroesse":"gross"}')).toEqual({
      farbschema: 'system',
      textgroesse: 'gross',
    })
    expect(leseEinstellungen('{"farbschema":"dunkel","textgroesse":3}')).toEqual({
      farbschema: 'dunkel',
      textgroesse: 'normal',
    })
  })

  it('unbekannte Felder (z. B. von einer neueren Version) stören nicht', () => {
    expect(leseEinstellungen('{"farbschema":"hell","textgroesse":"normal","neu":true}')).toEqual({
      farbschema: 'hell',
      textgroesse: 'normal',
    })
  })
})

describe('wirksamesSchema', () => {
  it('„Wie Handy" folgt dem System', () => {
    expect(wirksamesSchema('system', true)).toBe('dunkel')
    expect(wirksamesSchema('system', false)).toBe('hell')
  })

  it('Hell und Dunkel gelten unabhängig vom System', () => {
    for (const systemDunkel of [true, false]) {
      expect(wirksamesSchema('hell', systemDunkel)).toBe('hell')
      expect(wirksamesSchema('dunkel', systemDunkel)).toBe('dunkel')
    }
  })
})

describe('Textgrößen', () => {
  it('werden größer, und es passen dann weniger Spieler nebeneinander', () => {
    const prozent = TEXTGROESSEN.map((g) => TEXTGROESSE_PROZENT[g])
    const spalten = TEXTGROESSEN.map((g) => SPALTEN_OHNE_WISCHEN[g])
    expect(prozent[0]).toBe(100)
    expect([...prozent].sort((a, b) => a - b)).toEqual(prozent)
    expect([...spalten].sort((a, b) => b - a)).toEqual(spalten)
  })
})
