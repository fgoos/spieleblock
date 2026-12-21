// Laufende Rundenliste (Speicher-Schlüssel „liste" – nie ändern). Liegt im Modul, damit sie einen
// Abstecher ins Startmenü übersteht; jede Änderung wird sofort gespeichert. Gerechnet und
// geprüft wird in regeln.ts.
import { Gespeichert } from '../../lib/gespeichert.svelte'
import { bitteUmDauerhaftenSpeicher } from '../../lib/speicher'
import { ergebnis } from '../../lib/verlauf'
import { neuePartieId, verlauf } from '../../lib/verlauf.svelte'
import {
  ausSpeicher,
  type DatenL,
  kurzstatus,
  LEER_L,
  loescheRunde,
  neueListe,
  neueRunde,
  plaetze,
  setze,
  summen,
  zuSpeicher,
} from './regeln'

class ZustandListe {
  #daten = new Gespeichert<DatenL>('liste', LEER_L, ausSpeicher, zuSpeicher)

  get geladen() {
    return this.#daten.geladen
  }
  get speichertNicht() {
    return this.#daten.speichertNicht
  }
  /** `null` = keine Liste, die Aufstellung wird gezeigt. */
  get liste() {
    return this.#daten.wert.liste
  }
  get letzteNamen() {
    return this.#daten.wert.letzteNamen
  }
  get wenigerGewinnt() {
    return this.#daten.wert.wenigerGewinnt
  }
  summen = $derived(this.liste ? summen(this.liste) : [])
  plaetze = $derived(this.liste ? plaetze(this.liste, this.wenigerGewinnt) : [])
  /** Für „Weiterspielen" im Startmenü; `null`, solange nichts eingetragen ist. */
  get status() {
    return this.liste ? kurzstatus(this.liste, this.wenigerGewinnt) : null
  }

  laden() {
    return this.#daten.laden()
  }

  #mitListe(aendern: (l: NonNullable<DatenL['liste']>) => NonNullable<DatenL['liste']>) {
    if (this.liste) this.#daten.setzen({ ...this.#daten.wert, liste: aendern(this.liste) })
  }

  starten(namen: readonly string[]) {
    const liste = neueListe(namen)
    this.#daten.setzen({ ...this.#daten.wert, liste, letzteNamen: liste.spieler })
    bitteUmDauerhaftenSpeicher()
  }

  setze(runde: number, spieler: number, wert: number | null) {
    this.#mitListe((l) => setze(l, runde, spieler, wert))
  }

  neueRunde() {
    this.#mitListe(neueRunde)
  }

  loescheRunde(runde: number) {
    this.#mitListe((l) => loescheRunde(l, runde))
  }

  setzeWenigerGewinnt(wenigerGewinnt: boolean) {
    this.#daten.setzen({ ...this.#daten.wert, wenigerGewinnt })
  }

  /** Zurück zur Aufstellung; die Namen bleiben als Vorschlag. Steht etwas drin, kommt das Ergebnis in den Spielverlauf. */
  beenden() {
    const l = this.liste
    if (l && this.status !== null) {
      verlauf.melde({
        id: neuePartieId(),
        spiel: 'liste',
        wenigerGewinnt: this.wenigerGewinnt,
        spieler: ergebnis(l.spieler, summen(l), this.wenigerGewinnt),
      })
    }
    this.#daten.setzen({ ...this.#daten.wert, liste: null })
  }
}

export const spielListe = new ZustandListe()
