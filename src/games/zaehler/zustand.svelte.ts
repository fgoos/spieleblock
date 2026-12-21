// Laufende Zählung (Speicher-Schlüssel „zaehler" – nie ändern). Liegt im Modul, damit sie einen
// Abstecher ins Startmenü übersteht; jede Änderung wird sofort gespeichert. Gerechnet und
// geprüft wird in regeln.ts.
import { Gespeichert } from '../../lib/gespeichert.svelte'
import { bitteUmDauerhaftenSpeicher } from '../../lib/speicher'
import { ergebnis } from '../../lib/verlauf'
import { neuePartieId, verlauf } from '../../lib/verlauf.svelte'
import {
  ausSpeicher,
  type DatenZ,
  kurzstatus,
  LEER_Z,
  neueZaehlung,
  plaetze,
  punkte,
  rueckgaengig,
  SCHRITTE,
  zaehle,
  zuSpeicher,
} from './regeln'

class ZustandZaehler {
  #daten = new Gespeichert<DatenZ>('zaehler', LEER_Z, ausSpeicher, zuSpeicher)

  get geladen() {
    return this.#daten.geladen
  }
  get speichertNicht() {
    return this.#daten.speichertNicht
  }
  /** `null` = keine Zählung, die Aufstellung wird gezeigt. */
  get zaehlung() {
    return this.#daten.wert.zaehlung
  }
  get letzteNamen() {
    return this.#daten.wert.letzteNamen
  }
  get schritt() {
    return this.#daten.wert.schritt
  }
  punkte = $derived(this.zaehlung ? punkte(this.zaehlung) : [])
  plaetze = $derived(this.zaehlung ? plaetze(this.zaehlung) : [])
  /** Für „Weiterspielen" im Startmenü; `null`, solange niemand gezählt hat. */
  get status() {
    return this.zaehlung ? kurzstatus(this.zaehlung) : null
  }

  laden() {
    return this.#daten.laden()
  }

  starten(namen: readonly string[]) {
    const zaehlung = neueZaehlung(namen)
    this.#daten.setzen({ ...this.#daten.wert, zaehlung, letzteNamen: zaehlung.spieler })
    bitteUmDauerhaftenSpeicher()
  }

  /** Plus (richtung 1) oder Minus (−1) um die gewählte Schrittweite. */
  zaehle(spieler: number, richtung: 1 | -1) {
    if (!this.zaehlung) return
    this.#daten.setzen({ ...this.#daten.wert, zaehlung: zaehle(this.zaehlung, spieler, richtung * this.schritt) })
  }

  setzeSchritt(schritt: number) {
    if ((SCHRITTE as readonly number[]).includes(schritt)) this.#daten.setzen({ ...this.#daten.wert, schritt })
  }

  rueckgaengig() {
    if (this.zaehlung && this.zaehlung.verlauf.length > 0) {
      this.#daten.setzen({ ...this.#daten.wert, zaehlung: rueckgaengig(this.zaehlung) })
    }
  }

  /** Zurück zur Aufstellung; die Namen bleiben als Vorschlag. Wurde gezählt, kommt das Ergebnis in den Spielverlauf. */
  beenden() {
    const z = this.zaehlung
    if (z && z.verlauf.length > 0) {
      verlauf.melde({ id: neuePartieId(), spiel: 'zaehler', wenigerGewinnt: false, spieler: ergebnis(z.spieler, punkte(z)) })
    }
    this.#daten.setzen({ ...this.#daten.wert, zaehlung: null })
  }
}

export const spielZaehler = new ZustandZaehler()
