import { describe, expect, it } from 'vitest'
import { FESTE_SEITEN, leseRoute, spielLink } from '../lib/route'
import { findeSpiel, SPIELE } from './index'

describe('Spieleliste', () => {
  it('enthält alle Spiele in der Reihenfolge des Startmenüs', () => {
    expect(SPIELE.map((s) => s.id)).toEqual(['k', 'kx', 'q', 'zaehler', 'liste', 'wizard', 'phase10'])
  })

  it('jede ID ist eindeutig', () => {
    const ids = SPIELE.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('jede ID taugt als Adresse', () => {
    for (const { id } of SPIELE) {
      expect(id).toMatch(/^[a-z0-9-]+$/)
      expect(FESTE_SEITEN, `${id} ist schon eine feste Seite`).not.toContain(id)
      expect(leseRoute(spielLink(id))).toEqual({ seite: 'spiel', spielId: id })
    }
  })

  it('jedes Spiel hat Name, Untertitel, Spielweise und Komponente', () => {
    for (const spiel of SPIELE) {
      expect(spiel.name.trim()).not.toBe('')
      expect(spiel.untertitel.trim()).not.toBe('')
      expect(spiel.spielweise.trim()).not.toBe('')
      expect(spiel.komponente).toBeTypeOf('function')
      expect(spiel.anleitung, `${spiel.id}: Anleitung fehlt`).toBeTypeOf('function')
    }
  })

  it('findeSpiel liefert das Spiel oder nichts', () => {
    expect(findeSpiel('q')?.name).toBe('Qwixx')
    expect(findeSpiel('gibtsnicht')).toBeUndefined()
  })
})
