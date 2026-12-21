// Laufzeit-Zustand von Spielverlauf und Bestenliste (gespeichert unter „app:verlauf" – der
// Doppelpunkt kann in keiner Spiel-ID vorkommen). Die Spiele melden hier fertige Partien
// (melde) und wieder geöffnete (zurueckziehen). Gerechnet wird in verlauf.ts.
import { Gespeichert } from './gespeichert.svelte'
import { ausSpeicher, type Eintrag, entferne, trageEin, type Verlauf, zuSpeicher } from './verlauf'

class VerlaufZustand {
  #daten = new Gespeichert<Verlauf>('app:verlauf', [], ausSpeicher, zuSpeicher)
  /** Ist das Fenster „Verlauf & Bestenliste" offen? */
  offen = $state(false)

  get eintraege() {
    return this.#daten.wert
  }

  laden() {
    return this.#daten.laden()
  }

  /** Fertige Partie eintragen oder ihren Stand aktualisieren (gleiche ID). */
  melde(eintrag: Omit<Eintrag, 'datum'>) {
    this.#daten.setzen(trageEin(this.#daten.wert, eintrag, Date.now()))
  }

  /** Ganzen Verlauf übernehmen (nach dem Einlesen einer Sicherung, schon zusammengeführt). */
  uebernehme(v: Verlauf) {
    this.#daten.setzen(v)
  }

  /** Partie ist wieder offen (Rückgängig) oder der Eintrag soll weg. */
  zurueckziehen(id: string) {
    const neu = entferne(this.#daten.wert, id)
    if (neu !== this.#daten.wert) this.#daten.setzen(neu)
  }
}

export const verlauf = new VerlaufZustand()

/** Neue Kennung für eine Partie */
export const neuePartieId = () => crypto.randomUUID()
