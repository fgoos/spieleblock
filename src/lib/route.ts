// Adressen innerhalb der App (Hash-Routing: funktioniert auf GitHub Pages ohne Server-Regeln
// und lässt die Android-Zurück-Taste zum Startmenü statt aus der App führen).

export type Route = { seite: 'start' } | { seite: 'einstellungen' } | { seite: 'spiel'; spielId: string }

/** Adressen, die kein Spiel sind; ein Spiel darf keine dieser IDs bekommen. */
export const FESTE_SEITEN = ['einstellungen'] as const

/** "#/einstellungen" → Einstellungen, "#/k" → Spiel k. Alles andere → Startmenü. */
export function leseRoute(hash: string): Route {
  const treffer = /^#\/([a-z0-9-]+)\/?$/.exec(hash)
  if (!treffer) return { seite: 'start' }
  if (treffer[1] === 'einstellungen') return { seite: 'einstellungen' }
  return { seite: 'spiel', spielId: treffer[1] }
}

export const spielLink = (id: string) => `#/${id}`
export const EINSTELLUNGEN_LINK = '#/einstellungen'
