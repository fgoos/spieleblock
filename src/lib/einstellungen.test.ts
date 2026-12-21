import { describe, expect, it } from 'vitest'
import {
  FARBSCHEMATA,
  HAUPTFARBEN,
  leseEinstellungen,
  SPALTEN_OHNE_WISCHEN,
  STANDARD,
  TEXTGROESSE_PROZENT,
  TEXTGROESSEN,
  wirksamesSchema,
} from './einstellungen'

describe('leseEinstellungen', () => {
  it('nichts gespeichert: Standard (wie Handy, Grün, normale Schrift)', () => {
    expect(leseEinstellungen(null)).toEqual(STANDARD)
    expect(STANDARD).toEqual({ farbschema: 'system', hauptfarbe: 'blau', textgroesse: 'normal' })
  })

  it('liest gültige Werte', () => {
    for (const farbschema of FARBSCHEMATA) {
      for (const hauptfarbe of HAUPTFARBEN) {
        for (const textgroesse of TEXTGROESSEN) {
          const e = { farbschema, hauptfarbe, textgroesse }
          expect(leseEinstellungen(JSON.stringify(e))).toEqual(e)
        }
      }
    }
  })

  it('Stand von Version AP17 (noch ohne Hauptfarbe): bleibt erhalten, Hauptfarbe Standard (Blau)', () => {
    expect(leseEinstellungen('{"farbschema":"dunkel","textgroesse":"gross"}')).toEqual({
      farbschema: 'dunkel',
      hauptfarbe: 'blau',
      textgroesse: 'gross',
    })
  })

  it('kaputter Text oder falscher Typ: Standard', () => {
    for (const text of ['', '{', 'null', '42', '"dunkel"', '[]']) {
      expect(leseEinstellungen(text)).toEqual(STANDARD)
    }
  })

  it('ein unbrauchbarer Wert kostet nicht den anderen', () => {
    expect(leseEinstellungen('{"farbschema":"lila","hauptfarbe":"blau","textgroesse":"gross"}')).toEqual({
      farbschema: 'system',
      hauptfarbe: 'blau',
      textgroesse: 'gross',
    })
    expect(leseEinstellungen('{"farbschema":"dunkel","hauptfarbe":"pink","textgroesse":3}')).toEqual({
      farbschema: 'dunkel',
      hauptfarbe: 'blau',
      textgroesse: 'normal',
    })
  })

  it('wer Grün gewählt hatte, behält Grün', () => {
    expect(leseEinstellungen('{"farbschema":"system","hauptfarbe":"gruen","textgroesse":"normal"}').hauptfarbe).toBe('gruen')
  })

  it('unbekannte Felder (z. B. von einer neueren Version) stören nicht', () => {
    expect(leseEinstellungen('{"farbschema":"hell","hauptfarbe":"beere","textgroesse":"normal","neu":true}')).toEqual({
      farbschema: 'hell',
      hauptfarbe: 'beere',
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
    expect(prozent[TEXTGROESSEN.indexOf('normal')]).toBe(100)
    expect(prozent[0]).toBeLessThan(100)
    expect([...prozent].sort((a, b) => a - b)).toEqual(prozent)
    expect([...spalten].sort((a, b) => b - a)).toEqual(spalten)
  })
})
