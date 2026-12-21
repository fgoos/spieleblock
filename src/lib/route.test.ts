import { describe, expect, it } from 'vitest'
import { EINSTELLUNGEN_LINK, leseRoute, spielLink } from './route'

describe('leseRoute', () => {
  it('leere Adresse und "#/" führen zum Startmenü', () => {
    expect(leseRoute('')).toEqual({ seite: 'start' })
    expect(leseRoute('#/')).toEqual({ seite: 'start' })
  })

  it('erkennt ein Spiel, mit und ohne Schrägstrich am Ende', () => {
    expect(leseRoute('#/k')).toEqual({ seite: 'spiel', spielId: 'k' })
    expect(leseRoute('#/k/')).toEqual({ seite: 'spiel', spielId: 'k' })
  })

  it('unzulässige Adressen führen zum Startmenü', () => {
    for (const hash of ['#/K', '#/../x', '#/k/q', '#k', '#/a b']) {
      expect(leseRoute(hash)).toEqual({ seite: 'start' })
    }
  })

  it('spielLink und leseRoute passen zusammen', () => {
    expect(leseRoute(spielLink('q'))).toEqual({ seite: 'spiel', spielId: 'q' })
  })

  it('erkennt die Einstellungen (auch mit Schrägstrich am Ende)', () => {
    expect(leseRoute(EINSTELLUNGEN_LINK)).toEqual({ seite: 'einstellungen' })
    expect(leseRoute(EINSTELLUNGEN_LINK + '/')).toEqual({ seite: 'einstellungen' })
  })
})
