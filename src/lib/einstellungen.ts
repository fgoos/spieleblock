// Einstellungen der Darstellung (gelten auf diesem Gerät für alle Spiele): rein + getestet.
// Wie sie gespeichert und angewendet werden, steht in einstellungen.svelte.ts.

export const FARBSCHEMATA = ['system', 'hell', 'dunkel'] as const
export type Farbschema = (typeof FARBSCHEMATA)[number]

/** Farbe für Titel, Knöpfe und Hervorhebungen (die Spielfarben bleiben). Töne in app.css. */
export const HAUPTFARBEN = ['blau', 'gruen', 'beere', 'graphit'] as const
export type Hauptfarbe = (typeof HAUPTFARBEN)[number]

export const TEXTGROESSEN = ['klein', 'normal', 'gross', 'sehr-gross'] as const
export type Textgroesse = (typeof TEXTGROESSEN)[number]

export type Einstellungen = { farbschema: Farbschema; hauptfarbe: Hauptfarbe; textgroesse: Textgroesse }

export const STANDARD: Einstellungen = { farbschema: 'system', hauptfarbe: 'blau', textgroesse: 'normal' }

export const FARBSCHEMA_NAME: Record<Farbschema, string> = {
  system: 'Wie Handy',
  hell: 'Hell',
  dunkel: 'Dunkel',
}

export const HAUPTFARBE_NAME: Record<Hauptfarbe, string> = {
  gruen: 'Grün',
  blau: 'Blau',
  beere: 'Beere',
  graphit: 'Graphit',
}

export const TEXTGROESSE_NAME: Record<Textgroesse, string> = {
  klein: 'Klein',
  normal: 'Normal',
  gross: 'Groß',
  'sehr-gross': 'Sehr groß',
}

/** Schriftgröße der Seite; alle Maße der App hängen in rem daran und wachsen mit. */
export const TEXTGROESSE_PROZENT: Record<Textgroesse, number> = {
  klein: 87.5,
  normal: 100,
  gross: 112.5,
  'sehr-gross': 125,
}

/**
 * So viele Spieler passen im Kniffel-Block nebeneinander, ohne dass man seitlich wischen muss
 * (gemessen auf einem 360 px schmalen Handy, mit dreistelligen Summen; Klicktest prüft das).
 */
export const SPALTEN_OHNE_WISCHEN: Record<Textgroesse, number> = {
  klein: 7,
  normal: 6,
  gross: 5,
  'sehr-gross': 4,
}

/** Das Farbschema, das gerade gilt: „Wie Handy" folgt der Einstellung des Systems. */
export function wirksamesSchema(farbschema: Farbschema, systemDunkel: boolean): 'hell' | 'dunkel' {
  if (farbschema === 'system') return systemDunkel ? 'dunkel' : 'hell'
  return farbschema
}

const istEins = <T extends string>(liste: readonly T[], wert: unknown): wert is T =>
  typeof wert === 'string' && (liste as readonly string[]).includes(wert)

/**
 * Liest gespeicherte Einstellungen (JSON-Text). Was fehlt oder unbrauchbar ist, bekommt den
 * Standardwert – eine kaputte Angabe kostet nie die andere.
 */
export function leseEinstellungen(text: string | null): Einstellungen {
  let roh: unknown
  try {
    roh = text === null ? null : JSON.parse(text)
  } catch {
    roh = null
  }
  const obj = typeof roh === 'object' && roh !== null ? (roh as Record<string, unknown>) : {}
  return {
    farbschema: istEins(FARBSCHEMATA, obj.farbschema) ? obj.farbschema : STANDARD.farbschema,
    hauptfarbe: istEins(HAUPTFARBEN, obj.hauptfarbe) ? obj.hauptfarbe : STANDARD.hauptfarbe,
    textgroesse: istEins(TEXTGROESSEN, obj.textgroesse) ? obj.textgroesse : STANDARD.textgroesse,
  }
}
