// Laufende Phase-10-Partie (Speicher-Schlüssel „phase10" – nie ändern), samt der Runde, die gerade
// eingetragen wird. Ist die Partie vorbei, kommt sie in den Spielverlauf; per Rückgängig wieder
// offen → heraus. Gerechnet und geprüft wird in regeln.ts.
import { Gespeichert } from '../../lib/gespeichert.svelte'
import { bitteUmDauerhaftenSpeicher } from '../../lib/speicher'
import { neuePartieId, verlauf } from '../../lib/verlauf.svelte'
import {
  ausSpeicher,
  type DatenP,
  istVorbei,
  kurzstatus,
  LEER_P,
  leereRunde,
  neuePartie,
  type Partie,
  plaetze,
  rueckgaengig,
  type Runde,
  schliesseRunde,
  strafpunkte,
  zuSpeicher,
} from './regeln'

class ZustandPhase10 {
  #daten = new Gespeichert<DatenP>('phase10', LEER_P, ausSpeicher, zuSpeicher)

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
  /** Die Runde, die gerade eingetragen wird */
  get entwurf(): Runde | null {
    const p = this.partie
    if (!p || istVorbei(p)) return null
    return this.#daten.wert.entwurf ?? leereRunde(p)
  }
  /** Für „Weiterspielen" im Startmenü; `null`, solange keine Partie läuft. */
  get status() {
    return this.partie ? kurzstatus(this.partie) : null
  }

  laden() {
    return this.#daten.laden()
  }

  starten(namen: readonly string[]) {
    const partie = { ...neuePartie(namen), id: neuePartieId() }
    this.#daten.setzen({ partie, entwurf: null, letzteNamen: partie.spieler })
    bitteUmDauerhaftenSpeicher()
  }

  #setzeEntwurf(aendern: (r: Runde) => Runde) {
    const e = this.entwurf
    if (e) this.#daten.setzen({ ...this.#daten.wert, entwurf: aendern(e) })
  }

  /** Phase geschafft: ja/nein umschalten */
  umschalten(spieler: number) {
    this.#setzeEntwurf((r) => ({ ...r, geschafft: r.geschafft.map((g, i) => (i === spieler ? !g : g)) }))
  }

  /** Strafpunkte für eine Karte dazuzählen (5, 10, 15 oder 25) */
  zaehleKarte(spieler: number, wert: number) {
    this.#setzeEntwurf((r) => ({ ...r, punkte: r.punkte.map((pk, i) => (i === spieler ? Math.min(pk + wert, 995) : pk)) }))
  }

  punkteNull(spieler: number) {
    this.#setzeEntwurf((r) => ({ ...r, punkte: r.punkte.map((pk, i) => (i === spieler ? 0 : pk)) }))
  }

  schliesseRunde() {
    const p = this.partie
    const e = this.entwurf
    if (!p || !e) return
    this.#daten.setzen({ ...this.#daten.wert, partie: schliesseRunde(p, e), entwurf: null })
    this.#melde()
  }

  /** Letzte Runde zurücknehmen; sie steht danach wieder zum Korrigieren da. */
  rueckgaengig() {
    const p = this.partie
    if (!p || p.runden.length === 0) return
    const { partie, runde } = rueckgaengig(p)
    this.#daten.setzen({ ...this.#daten.wert, partie, entwurf: runde })
    this.#melde()
  }

  /** Zurück zur Aufstellung; die Namen bleiben als Vorschlag. */
  beenden() {
    this.#daten.setzen({ ...this.#daten.wert, partie: null, entwurf: null })
  }

  /** Spielverlauf: vorbei → drin (Strafpunkte, wenige gewinnen), per Rückgängig wieder offen → heraus. */
  #melde() {
    let p: Partie | null = this.partie
    if (!p) return
    if (!istVorbei(p)) {
      if (p.id) verlauf.zurueckziehen(p.id)
      return
    }
    if (!p.id) {
      p = { ...p, id: neuePartieId() }
      this.#daten.setzen({ ...this.#daten.wert, partie: p })
    }
    const pk = strafpunkte(p)
    const pl = plaetze(p)
    verlauf.melde({
      id: p.id!,
      spiel: 'phase10',
      wenigerGewinnt: true,
      spieler: p.spieler.map((name, i) => ({ name, punkte: pk[i], platz: pl[i] })),
    })
  }
}

export const spielPhase10 = new ZustandPhase10()
