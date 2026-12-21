// Laufende Wizard-Partie (Speicher-Schlüssel „wizard" – nie ändern). Liegt im Modul, damit sie
// einen Abstecher ins Startmenü übersteht; jede Änderung wird sofort gespeichert. Ist die letzte
// Runde gezählt, kommt die Partie in den Spielverlauf; per Rückgängig wieder offen → heraus.
import { Gespeichert } from '../../lib/gespeichert.svelte'
import { bitteUmDauerhaftenSpeicher } from '../../lib/speicher'
import { ergebnis } from '../../lib/verlauf'
import { neuePartieId, verlauf } from '../../lib/verlauf.svelte'
import {
  ausSpeicher,
  type DatenW,
  kurzstatus,
  LEER_W,
  naechsterSchritt,
  neuePartie,
  type Partie,
  punkte,
  rueckgaengig,
  sageAn,
  zaehleStiche,
  zuSpeicher,
} from './regeln'

class ZustandWizard {
  #daten = new Gespeichert<DatenW>('wizard', LEER_W, ausSpeicher, zuSpeicher)

  get geladen() {
    return this.#daten.geladen
  }
  get speichertNicht() {
    return this.#daten.speichertNicht
  }
  /** `null` = keine Partie, die Aufstellung wird gezeigt. */
  get partie() {
    return this.#daten.wert.partie
  }
  get letzteNamen() {
    return this.#daten.wert.letzteNamen
  }
  punkte = $derived(this.partie ? punkte(this.partie) : [])
  schritt = $derived(this.partie ? naechsterSchritt(this.partie) : null)
  /** Für „Weiterspielen" im Startmenü; `null`, solange keine Partie läuft. */
  get status() {
    return this.partie ? kurzstatus(this.partie) : null
  }

  laden() {
    return this.#daten.laden()
  }

  starten(namen: readonly string[]) {
    const partie = { ...neuePartie(namen), id: neuePartieId() }
    this.#daten.setzen({ partie, letzteNamen: partie.spieler })
    bitteUmDauerhaftenSpeicher()
  }

  #aendere(neu: Partie) {
    this.#daten.setzen({ ...this.#daten.wert, partie: neu })
    this.#melde()
  }

  sageAn(ansagen: readonly number[]) {
    if (this.partie) this.#aendere(sageAn(this.partie, ansagen))
  }

  zaehleStiche(stiche: readonly number[]) {
    if (this.partie) this.#aendere(zaehleStiche(this.partie, stiche))
  }

  rueckgaengig() {
    if (this.partie && this.partie.runden.length > 0) this.#aendere(rueckgaengig(this.partie))
  }

  /** Zurück zur Aufstellung; die Namen bleiben als Vorschlag. */
  beenden() {
    this.#daten.setzen({ ...this.#daten.wert, partie: null })
  }

  /** Spielverlauf: fertige Partie drin, per Rückgängig wieder offen → heraus. */
  #melde() {
    let p = this.partie
    if (!p) return
    if (naechsterSchritt(p).art !== 'ende') {
      if (p.id) verlauf.zurueckziehen(p.id)
      return
    }
    if (!p.id) {
      p = { ...p, id: neuePartieId() }
      this.#daten.setzen({ ...this.#daten.wert, partie: p })
    }
    verlauf.melde({ id: p.id!, spiel: 'wizard', wenigerGewinnt: false, spieler: ergebnis(p.spieler, punkte(p)) })
  }
}

export const spielWizard = new ZustandWizard()
