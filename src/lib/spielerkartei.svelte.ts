// Laufzeit-Zustand der Spielerkartei (gespeichert unter „app:spieler" – der Doppelpunkt kann in
// keiner Spiel-ID vorkommen, also keine Verwechslung). Dazu, ob die Verwaltung offen ist.
// Gerechnet und geprüft wird in spielerkartei.ts.
import { Gespeichert } from './gespeichert.svelte'
import {
  aendere,
  ausSpeicher,
  entferne,
  ergaenze,
  finde,
  fuegeHinzu,
  type Kartei,
  nachZuletzt,
  type Spielerfarbe,
  zuSpeicher,
} from './spielerkartei'

const neueId = () => crypto.randomUUID()

class SpielerkarteiZustand {
  #daten = new Gespeichert<Kartei>('app:spieler', [], ausSpeicher, zuSpeicher)
  /** Ist das Fenster „Spieler verwalten" offen? */
  offen = $state(false)

  get spieler() {
    return this.#daten.wert
  }
  /** Zuletzt gespielte zuerst */
  sortiert = $derived(nachZuletzt(this.#daten.wert))

  finde(name: string) {
    return finde(this.#daten.wert, name)
  }

  laden() {
    return this.#daten.laden()
  }

  /** Nach dem Start einer Partie: neue Namen aufnehmen, bekannte als zuletzt gespielt merken. */
  ergaenze(namen: readonly string[]) {
    this.#daten.setzen(ergaenze(this.#daten.wert, namen, Date.now(), neueId))
  }

  /** Wirft mit verständlicher Meldung (leerer oder doppelter Name). */
  fuegeHinzu(name: string) {
    this.#daten.setzen(fuegeHinzu(this.#daten.wert, name, Date.now(), neueId))
  }

  /** Wirft mit verständlicher Meldung (leerer oder doppelter Name). */
  aendere(id: string, aenderung: { name?: string; farbe?: Spielerfarbe; symbol?: string | null }) {
    this.#daten.setzen(aendere(this.#daten.wert, id, aenderung))
  }

  entferne(id: string) {
    this.#daten.setzen(entferne(this.#daten.wert, id))
  }

  /** Ganze Kartei übernehmen (nach dem Einlesen einer Sicherung, schon zusammengeführt). */
  uebernehme(k: Kartei) {
    this.#daten.setzen(k)
  }
}

export const kartei = new SpielerkarteiZustand()
