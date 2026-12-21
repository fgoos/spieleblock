// Sichern & Wiederherstellen (AP16): Spielerliste und Spielverlauf als eine Datei, z. B. um sie
// auf ein anderes Handy zu bringen. Beim Einlesen wird zusammengeführt, nie ersetzt: Partien,
// die schon da sind (gleiche ID), und Spieler, die es schon gibt (gleicher Name), bleiben, wie
// sie sind. Rein, ohne Svelte/DOM; getestet in sicherung.test.ts.
import { ausSpeicher as karteiAusSpeicher, finde, type Kartei, MAX_KARTEI } from './spielerkartei'
import { ausSpeicher as verlaufAusSpeicher, MAX_EINTRAEGE, type Verlauf } from './verlauf'

/** Bei jeder inkompatiblen Änderung erhöhen und das Einlesen der alten Version ergänzen. */
export const SICHERUNG_VERSION = 1
const KENNUNG = 'spieleblock-sicherung'
/** Sicherungen aus der App unter ihrem früheren Namen lassen sich weiter einlesen. */
const FRUEHERE_KENNUNGEN = ['punktsieg-sicherung']

export type Sicherung = { readonly spieler: Kartei; readonly verlauf: Verlauf }

/** Inhalt der Sicherungsdatei. */
export function erstelleSicherung(spieler: Kartei, verlauf: Verlauf, jetzt: Date) {
  return { art: KENNUNG, version: SICHERUNG_VERSION, erstellt: jetzt.toISOString(), spieler, verlauf }
}

/** Dateiname, z. B. spieleblock-sicherung-2026-12-21.json */
export const dateiname = (jetzt: Date) =>
  `${KENNUNG}-${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, '0')}-${String(jetzt.getDate()).padStart(2, '0')}.json`

/** Liest den Text einer Sicherungsdatei. Wirft mit verständlicher Meldung, wenn sie nicht passt. */
export function liesSicherung(text: string): Sicherung {
  let roh: unknown
  try {
    roh = JSON.parse(text)
  } catch {
    throw new Error('Das ist keine Sicherungsdatei von Spieleblock (kein gültiges Format).')
  }
  const art = typeof roh === 'object' && roh !== null ? (roh as Record<string, unknown>).art : undefined
  if (art !== KENNUNG && !FRUEHERE_KENNUNGEN.includes(art as string)) {
    throw new Error('Das ist keine Sicherungsdatei von Spieleblock.')
  }
  const r = roh as Record<string, unknown>
  if (r.version !== SICHERUNG_VERSION) {
    throw new Error('Diese Sicherung stammt von einer anderen App-Version und lässt sich hier nicht einlesen.')
  }
  // Die Prüfung der Teile ist dieselbe wie beim Laden aus dem Speicher.
  const spieler = karteiAusSpeicher({ version: 1, spieler: r.spieler })
  const verlauf = verlaufAusSpeicher({ version: 1, eintraege: r.verlauf })
  if (spieler === null || verlauf === null) throw new Error('Die Sicherung ist beschädigt.')
  return { spieler, verlauf }
}

export type Zusammengefuehrt = Sicherung & { readonly neueSpieler: number; readonly neuePartien: number }

/** Führt eine eingelesene Sicherung mit dem zusammen, was schon auf dem Gerät ist. */
export function fuehreZusammen(lokal: Sicherung, neu: Sicherung): Zusammengefuehrt {
  const spieler = [...lokal.spieler]
  let neueSpieler = 0
  for (const s of neu.spieler) {
    if (spieler.length >= MAX_KARTEI) break
    if (finde(spieler, s.name)) continue
    // gleiche ID bei anderem Namen (sehr unwahrscheinlich): neue ID, damit nichts verwechselt wird
    const id = spieler.some((x) => x.id === s.id) ? `${s.id}-${spieler.length}` : s.id
    spieler.push({ ...s, id })
    neueSpieler++
  }

  const bekannt = new Set(lokal.verlauf.map((e) => e.id))
  const dazu = neu.verlauf.filter((e) => !bekannt.has(e.id))
  // nach Datum ordnen; werden es zu viele, fallen die ältesten weg
  const verlauf = [...lokal.verlauf, ...dazu].sort((a, b) => a.datum - b.datum).slice(-MAX_EINTRAEGE)
  const neuePartien = dazu.filter((e) => verlauf.includes(e)).length
  return { spieler, verlauf, neueSpieler, neuePartien }
}
