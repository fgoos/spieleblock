// Die Spieleliste. Ein neues Spiel = eigener Ordner unter src/games/<id>/ + ein Eintrag hier
// (Anleitung: CLAUDE.md, „So kommt ein neues Spiel dazu").
import type { Component } from 'svelte'
import type { SymbolArt } from '../lib/SpielSymbol.svelte'
import AnleitungK from './k/Anleitung.svelte'
import SpielK from './k/SpielK.svelte'
import { spielK } from './k/zustand.svelte'
import AnleitungKX from './kx/Anleitung.svelte'
import SpielKX from './kx/SpielKX.svelte'
import { spielKX } from './kx/zustand.svelte'
import AnleitungQ from './q/Anleitung.svelte'
import SpielQ from './q/SpielQ.svelte'
import { spielQ } from './q/zustand.svelte'
import AnleitungListe from './liste/Anleitung.svelte'
import SpielListe from './liste/SpielListe.svelte'
import { spielListe } from './liste/zustand.svelte'
import AnleitungPhase10 from './phase10/Anleitung.svelte'
import SpielPhase10 from './phase10/SpielPhase10.svelte'
import { spielPhase10 } from './phase10/zustand.svelte'
import AnleitungWizard from './wizard/Anleitung.svelte'
import SpielWizard from './wizard/SpielWizard.svelte'
import { spielWizard } from './wizard/zustand.svelte'
import AnleitungZaehler from './zaehler/Anleitung.svelte'
import SpielZaehler from './zaehler/SpielZaehler.svelte'
import { spielZaehler } from './zaehler/zustand.svelte'

export type SpielEintrag = {
  /** Teil der Adresse und Schlüssel für gespeicherte Partien: nie mehr ändern. Nur a–z, 0–9, "-". */
  id: string
  /** Anzeigename, jederzeit änderbar. */
  name: string
  untertitel: string
  /** Symbol auf der Kachel im Startmenü (lib/SpielSymbol.svelte). */
  symbol: SymbolArt
  /** Wie gespielt wird, z. B. „Ein Block für alle"; steht unten auf der Kachel. */
  spielweise: string
  komponente: Component
  /** Anleitung in eigenen Worten; öffnet sich über „?" in der Kopfzeile. */
  anleitung?: Component
  /** Gespeicherte Partie: wird beim App-Start geladen; `status` erscheint auf der Kachel. */
  zustand?: SpielZustand
}

export type SpielZustand = {
  laden(): Promise<void>
  /** z. B. „Runde 7 von 13 · Blau ist dran"; `null`, wenn keine Partie läuft. */
  readonly status: string | null
}

export const SPIELE: readonly SpielEintrag[] = [
  {
    id: 'k',
    name: 'Kniffel',
    untertitel: 'Fünf Würfel, 13 Kästchen',
    symbol: 'wuerfel5',
    spielweise: 'Ein Block für alle',
    komponente: SpielK,
    anleitung: AnleitungK,
    zustand: spielK,
  },
  {
    id: 'kx',
    name: 'Kniffel Extreme',
    untertitel: 'Sechs Würfel, 22 Kästchen, Zusatzwurf-Chips',
    symbol: 'wuerfel6',
    spielweise: 'Ein Block für alle',
    komponente: SpielKX,
    anleitung: AnleitungKX,
    zustand: spielKX,
  },
  {
    id: 'q',
    name: 'Qwixx',
    untertitel: 'Vier Farbreihen zum Ankreuzen',
    symbol: 'reihen',
    spielweise: 'Ein Block pro Handy',
    komponente: SpielQ,
    anleitung: AnleitungQ,
    zustand: spielQ,
  },
  {
    id: 'zaehler',
    name: 'Zähler',
    untertitel: 'Punkte zählen mit Plus und Minus, für jedes Spiel',
    symbol: 'plusminus',
    spielweise: 'Ein Zähler für alle',
    komponente: SpielZaehler,
    anleitung: AnleitungZaehler,
    zustand: spielZaehler,
  },
  {
    id: 'liste',
    name: 'Rundenliste',
    untertitel: 'Punkte je Runde, z. B. für Rommé oder Skyjo',
    symbol: 'liste',
    spielweise: 'Eine Liste für alle',
    komponente: SpielListe,
    anleitung: AnleitungListe,
    zustand: spielListe,
  },
  {
    id: 'wizard',
    name: 'Wizard',
    untertitel: 'Stiche ansagen und zählen, die App rechnet',
    symbol: 'karten',
    spielweise: 'Ein Block für alle',
    komponente: SpielWizard,
    anleitung: AnleitungWizard,
    zustand: spielWizard,
  },
  {
    id: 'phase10',
    name: 'Phase 10',
    untertitel: 'Phasen und Strafpunkte, die App zählt mit',
    symbol: 'phasen',
    spielweise: 'Ein Block für alle',
    komponente: SpielPhase10,
    anleitung: AnleitungPhase10,
    zustand: spielPhase10,
  },
]

export const findeSpiel = (id: string) => SPIELE.find((spiel) => spiel.id === id)
