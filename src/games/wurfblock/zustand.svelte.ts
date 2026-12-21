// Laufzeit-Zustand eines Würfelblock-Spiels (je Spiel eine Instanz, z. B. Kniffel, Kniffel
// Extreme). Liegt im Modul, nicht in der Komponente: Wer kurz ins Startmenü wechselt (oder auf
// Android „Zurück" drückt), findet die Partie unverändert vor. Jede Änderung wird sofort
// gespeichert (IndexedDB), damit die Partie auch das Schließen der App übersteht.
// Gerechnet und geprüft wird hier nichts – das machen partie.ts und speicherformat.ts.
import { Gespeichert } from '../../lib/gespeichert.svelte'
import { bitteUmDauerhaftenSpeicher } from '../../lib/speicher'
import { ergebnis } from '../../lib/verlauf'
import { neuePartieId, verlauf } from '../../lib/verlauf.svelte'
import { partieLogik } from './partie'
import type { Regelwerk } from './regelwerk'
import { ausSpeicher, type Daten, LEER, zuSpeicher } from './speicherformat'

export class WurfblockZustand {
  readonly spielId: string
  readonly regelwerk: Regelwerk
  readonly logik: ReturnType<typeof partieLogik<string>>
  #daten: Gespeichert<Daten>

  /** @param id Spiel-ID, zugleich Speicher-Schlüssel – nie ändern. */
  constructor(id: string, regelwerk: Regelwerk) {
    this.spielId = id
    this.regelwerk = regelwerk
    this.logik = partieLogik(regelwerk)
    this.#daten = new Gespeichert<Daten>(id, LEER, (roh) => ausSpeicher(regelwerk, roh), zuSpeicher)
  }

  /** Erst danach wird etwas angezeigt. */
  get geladen() {
    return this.#daten.geladen
  }
  /** true = dieser Browser speichert nicht (oder das letzte Speichern scheiterte). */
  get speichertNicht() {
    return this.#daten.speichertNicht
  }
  /** `null` = keine Partie, die Aufstellung wird gezeigt. */
  get stand() {
    return this.#daten.wert.stand
  }
  /** Die zuletzt eingegebenen Namen, als Vorschlag für die nächste Partie. */
  get letzteNamen() {
    return this.#daten.wert.letzteNamen
  }
  /** Für die Kachel im Startmenü; `null`, wenn keine Partie läuft. */
  get status() {
    return this.stand ? this.logik.kurzstatus(this.stand.partie) : null
  }

  laden() {
    return this.#daten.laden()
  }

  starten(namen: readonly string[]) {
    this.#daten.setzen({ stand: { ...this.logik.starte(namen), id: neuePartieId() }, letzteNamen: [...namen] })
    bitteUmDauerhaftenSpeicher()
  }

  setze(spieler: number, feld: string, wert: number | null) {
    const stand = this.stand
    if (!stand) return
    const neu = this.logik.aendere(stand, spieler, feld, wert)
    if (neu !== stand) {
      this.#daten.setzen({ ...this.#daten.wert, stand: neu })
      this.#melde()
    }
  }

  chipEinsetzen(spieler: number) {
    const stand = this.stand
    if (!stand || !this.logik.kannChipEinsetzen(stand.partie, spieler)) return
    this.#daten.setzen({ ...this.#daten.wert, stand: this.logik.setzeChip(stand, spieler) })
    this.#melde()
  }

  rueckgaengig() {
    const stand = this.stand
    if (!stand || stand.verlauf.length === 0) return
    this.#daten.setzen({ ...this.#daten.wert, stand: this.logik.rueckgaengig(stand) })
    this.#melde()
  }

  /**
   * Spielverlauf: Ist die Partie fertig, steht sie mit ihrem aktuellen Stand drin; ist sie per
   * Rückgängig wieder offen, fliegt sie heraus. Ältere Partien ohne ID bekommen hier eine.
   */
  #melde() {
    let stand = this.stand
    if (!stand) return
    if (!this.logik.istPartieFertig(stand.partie)) {
      if (stand.id) verlauf.zurueckziehen(stand.id)
      return
    }
    if (!stand.id) {
      stand = { ...stand, id: neuePartieId() }
      this.#daten.setzen({ ...this.#daten.wert, stand })
    }
    const p = stand.partie
    verlauf.melde({
      id: stand.id!,
      spiel: this.spielId,
      wenigerGewinnt: false,
      spieler: ergebnis(
        p.spieler,
        p.bloecke.map((b) => this.logik.gesamt(b)),
      ),
    })
  }

  beenden() {
    this.#daten.setzen({ ...this.#daten.wert, stand: null })
  }
}
