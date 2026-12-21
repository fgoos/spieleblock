// Einstellungen der Darstellung: gespeichert und auf die Seite angewendet.
// Bewusst localStorage statt IndexedDB (speicher.ts): Es lässt sich synchron lesen, also steht
// das Farbschema schon, bevor die App das erste Mal zeichnet – kein helles Aufblitzen im Dunkeln.
// Geht das Speichern nicht (z. B. privater Modus), gelten die Einstellungen bis zum Schließen.
import { APP } from '../app-info'
import {
  type Einstellungen,
  leseEinstellungen,
  SPALTEN_OHNE_WISCHEN,
  TEXTGROESSE_PROZENT,
  wirksamesSchema,
} from './einstellungen'

const SCHLUESSEL = `${APP.speicherPraefix}einstellungen`
// In Tests (Node) gibt es kein Fenster: Dann gelten die Standardwerte, angewendet wird nichts.
const imBrowser = typeof window !== 'undefined'
const systemDunkel = imBrowser ? matchMedia('(prefers-color-scheme: dark)') : null

function liesGespeichert(): string | null {
  try {
    return localStorage.getItem(SCHLUESSEL)
  } catch {
    return null
  }
}

class EinstellungenZustand {
  wert = $state.raw<Einstellungen>(leseEinstellungen(liesGespeichert()))

  /** Ab wie vielen Spielern der Kniffel-Block seitlich gewischt wird (hängt an der Textgröße). */
  get spaltenOhneWischen(): number {
    return SPALTEN_OHNE_WISCHEN[this.wert.textgroesse]
  }

  setze(aenderung: Partial<Einstellungen>): void {
    this.wert = { ...this.wert, ...aenderung }
    try {
      localStorage.setItem(SCHLUESSEL, JSON.stringify(this.wert))
    } catch {
      // nicht speicherbar: gilt trotzdem, bis die App geschlossen wird
    }
    wendeAn()
  }
}

export const einstellungen = new EinstellungenZustand()

/**
 * Setzt Farbschema, Hauptfarbe und Textgröße am <html>-Element (app.css hängt daran) und färbt
 * die Statusleiste passend zum Hintergrund.
 */
function wendeAn(): void {
  if (!systemDunkel) return
  const { farbschema, hauptfarbe, textgroesse } = einstellungen.wert
  const html = document.documentElement
  html.dataset.schema = wirksamesSchema(farbschema, systemDunkel.matches)
  html.dataset.hauptfarbe = hauptfarbe
  html.style.fontSize = `${TEXTGROESSE_PROZENT[textgroesse]}%`
  const papier = getComputedStyle(html).getPropertyValue('--papier').trim()
  if (papier) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', papier)
}

// Sofort beim Laden des Moduls (main.ts importiert es vor dem ersten Zeichnen) und immer,
// wenn das Handy zwischen Hell und Dunkel wechselt.
wendeAn()
systemDunkel?.addEventListener('change', wendeAn)
