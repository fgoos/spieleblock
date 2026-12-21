<!--
  Rundenliste im Look „Glas & Karten": Kopfleiste mit Namen, Summe und Platz (wie im Würfelblock),
  darunter je Runde eine Zeile; Feld antippen öffnet den Ziffernblock. Gerechnet wird in
  regeln.ts, gespeichert in zustand.svelte.ts.
-->
<script lang="ts">
  import Aufstellung from '../../lib/Aufstellung.svelte'
  import { einstellungen } from '../../lib/einstellungen.svelte'
  import { MAX_RUNDEN, naechstesLeeres } from './regeln'
  import ZahlEingabe from './ZahlEingabe.svelte'
  import { spielListe as z } from './zustand.svelte'

  type Feld = { runde: number; spieler: number }

  const liste = $derived(z.liste)
  const spielerzahl = $derived(liste?.spieler.length ?? 0)
  const mehrere = $derived(spielerzahl > 1)
  /** Platz 1 wird erst hervorgehoben, wenn nicht alle gleichauf sind. */
  const jemandVorn = $derived(z.plaetze.some((p) => p > 1))
  /** Wie im Würfelblock: mehr Spieler als nebeneinander passen → seitlich wischen. */
  const breit = $derived(spielerzahl > einstellungen.spaltenOhneWischen)

  let auswahl = $state<Feld | null>(null)
  /** Nach dem Eintragen geht es mit dem nächsten leeren Feld der Runde weiter. */
  let danach: Feld | null = null

  function eintragen(feld: Feld, wert: number | null) {
    z.setze(feld.runde, feld.spieler, wert)
    const n = wert === null || !z.liste ? null : naechstesLeeres(z.liste, feld.runde, feld.spieler)
    danach = n === null ? null : { runde: feld.runde, spieler: n }
  }

  function geschlossen() {
    auswahl = danach
    danach = null
  }

  function neueRunde() {
    z.neueRunde()
    // gleich das erste Feld der neuen Runde öffnen
    if (z.liste) auswahl = { runde: z.liste.runden.length - 1, spieler: 0 }
  }

  function beenden() {
    if (confirm(z.status ? 'Liste beenden? Das Ergebnis kommt in den Spielverlauf.' : 'Liste beenden?')) z.beenden()
  }
</script>

<!-- Spielfarbe: als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<div class="spiel" style:--akzent="#4f52b5" style:--akzent-hell="rgb(79 82 181 / 0.12)">
  {#if z.speichertNicht}
    <p class="warnung" role="status">
      Dieser Browser speichert gerade nicht. Schließt du die App, gehen die Punkte verloren.
    </p>
  {/if}

  {#if z.geladen}
    {#if liste}
      {#if mehrere}
        <div class="wertung">
          <span id="wertung-titel">Es gewinnt, wer …</span>
          <div class="segment" role="group" aria-labelledby="wertung-titel">
            <button aria-pressed={!z.wenigerGewinnt} onclick={() => z.setzeWenigerGewinnt(false)}>die meisten Punkte hat</button>
            <button aria-pressed={z.wenigerGewinnt} onclick={() => z.setzeWenigerGewinnt(true)}>die wenigsten hat</button>
          </div>
        </div>
      {/if}

      <div class="block" class:breit class:mit-plaetzen={mehrere} style:--spalten={spielerzahl}>
        <table>
          <caption class="sr-only">Rundenliste</caption>
          <thead>
            <tr>
              <th scope="col" class="ecke">
                <span class="sr-only">Runde</span>
                <span class="kopfname" aria-hidden="true">&nbsp;</span>
                <span class="kopfpunkte ecke-text" aria-hidden="true">Summe</span>
                {#if mehrere}<span class="kopfplatz ecke-text" aria-hidden="true">Platz</span>{/if}
              </th>
              {#each liste.spieler as name, s (s)}
                <th scope="col" class="name" title={name}>
                  <span class="kopfname">{name}</span>
                  <span class="kopfpunkte">{z.summen[s]}</span>
                  {#if mehrere}
                    <span class="kopfplatz" class:vorn={z.plaetze[s] === 1 && jemandVorn}
                      ><span class="sr-only">Platz </span>{z.plaetze[s]}.</span
                    >
                  {/if}
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            <tr class="teil">
              <th scope="rowgroup" colspan={spielerzahl + 1}><span>Runden</span></th>
            </tr>
            {#each liste.runden as runde, r (r)}
              <tr>
                <th scope="row"><span class="sr-only">Runde </span>{r + 1}</th>
                {#each runde as wert, s (s)}
                  <td>
                    <button
                      class="zelle"
                      class:leer={wert === null}
                      aria-label="{liste.spieler[s]}, Runde {r + 1}: {wert === null ? 'leer' : `${wert} Punkte`}"
                      onclick={() => (auswahl = { runde: r, spieler: s })}>{wert ?? ''}</button
                    >
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if liste.runden.length < MAX_RUNDEN}
        <button class="neue-runde" onclick={neueRunde}
          ><span class="plus" aria-hidden="true">+</span> Runde {liste.runden.length + 1} hinzufügen</button
        >
      {/if}

      <div class="aktionen">
        <p class="stand">{z.status ?? 'Noch nichts eingetragen'}</p>
        <button class="glasknopf beenden" aria-label="Liste beenden" onclick={beenden}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 21V4" />
            <path d="M5 4h13l-2.5 4.5L18 13H5" />
          </svg>
        </button>
      </div>

      {#if auswahl}
        {@const a = auswahl}
        {#key a}
          <ZahlEingabe
            runde={a.runde + 1}
            spielerName={liste.spieler[a.spieler]}
            aktuell={liste.runden[a.runde]?.[a.spieler] ?? null}
            onwahl={(wert) => eintragen(a, wert)}
            onloeschenRunde={() => z.loescheRunde(a.runde)}
            onschliessen={geschlossen}
          />
        {/key}
      {/if}
    {:else}
      <Aufstellung letzteNamen={z.letzteNamen} onstarten={(namen) => z.starten(namen)}>
        Für jedes Spiel mit Punkten je Runde, zum Beispiel Rommé oder Skyjo.
      </Aufstellung>
    {/if}
  {/if}
</div>

<style>
  /* Akzent als Schrift: im Dunkeln aufgehellt (wie im Würfelblock) */
  .spiel {
    --akzent-schrift: var(--akzent);
  }
  :global([data-schema='dunkel']) .spiel {
    --akzent-schrift: color-mix(in srgb, var(--akzent), white 40%);
  }

  /* Wer gewinnt: Segment-Schalter */
  .wertung {
    display: grid;
    gap: 0.45rem;
    margin: 0.9rem 0 0;
  }
  .wertung > span {
    margin-left: 0.25rem;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .segment {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.2rem;
    padding: 0.2rem;
    border-radius: 1.4rem;
    background: var(--glas);
  }
  .segment button {
    min-height: 2.5rem;
    padding: 0.3rem 0.5rem;
    border: 0;
    border-radius: 1.2rem;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.15;
  }
  .segment button[aria-pressed='true'] {
    background: var(--akzent);
    color: #fff;
    font-weight: 800;
  }

  /* Tabelle wie im Würfelblock (games/wurfblock/Block.svelte), Spalte links: Rundennummer */
  .block {
    --feldspalte: 3.25rem;
    margin: 0.9rem 0 0;
  }
  .block.breit {
    overflow-x: auto;
  }
  .breit table {
    min-width: calc(var(--feldspalte) + var(--spalten) * 3.5rem);
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0;
    text-align: center;
  }

  /* Kopfleiste: Pille mit Namen, Summe und Platz; bleibt unter der Kopfzeile stehen */
  thead th {
    position: sticky;
    top: var(--kopf-hoehe);
    z-index: 2;
    height: 3.6rem;
    padding: 0.3rem 0.15rem;
    background: var(--papier);
    box-shadow:
      0 -0.35rem 0 var(--papier),
      0 0.35rem 0 var(--papier);
    font-size: 0.85rem;
    line-height: 1.15;
  }
  .mit-plaetzen thead th {
    height: 4.4rem;
  }
  .breit thead th {
    top: 0;
  }
  thead th::before {
    content: '';
    position: absolute;
    inset: 0;
    border-top: 1px solid var(--glas-rand);
    border-bottom: 1px solid var(--glas-rand);
    background: var(--karte-hoch);
  }
  thead th:first-child::before {
    border-left: 1px solid var(--glas-rand);
    border-radius: 1.8rem 0 0 1.8rem;
  }
  thead th:last-child::before {
    border-right: 1px solid var(--glas-rand);
    border-radius: 0 1.8rem 1.8rem 0;
  }
  thead th > span:not(.sr-only) {
    position: relative;
    z-index: 1;
  }
  thead th.ecke {
    width: var(--feldspalte);
    left: 0;
    z-index: 3;
    padding-left: 0.7rem;
    text-align: left;
  }
  .kopfname {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
    font-weight: 600;
  }
  .ecke .kopfname {
    visibility: hidden;
  }
  .kopfpunkte {
    display: block;
    font-size: 1.05rem;
    font-weight: 700;
    line-height: 1.25;
  }
  .kopfplatz {
    display: block;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--tinte-leise);
  }
  .kopfplatz.vorn {
    font-weight: 800;
    color: var(--akzent-schrift);
  }
  .ecke-text {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--tinte-leise);
  }

  /* Titel „Runden" über der Karte (wie „Oben"/„Unten" im Würfelblock) */
  tr.teil th {
    padding: 1.1rem 0 0.45rem;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--tinte-leise);
    text-align: left;
  }
  tr.teil th span {
    position: sticky;
    left: 0.35rem;
    padding-left: 0.35rem;
  }

  /* Die Runden auf einer Karte */
  tbody tr:not(.teil) > * {
    background: var(--karte);
    border-bottom: 1px solid var(--linie);
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  tr.teil + tr > :first-child {
    border-top-left-radius: 1.1rem;
  }
  tr.teil + tr > :last-child {
    border-top-right-radius: 1.1rem;
  }
  tbody tr:last-child > :first-child {
    border-bottom-left-radius: 1.1rem;
  }
  tbody tr:last-child > :last-child {
    border-bottom-right-radius: 1.1rem;
  }
  tbody tr:not(.teil) th {
    position: sticky;
    left: 0;
    z-index: 1;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .zelle {
    position: relative;
    display: block;
    width: 100%;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 1.1rem;
    font-weight: 600;
  }
  .zelle:active {
    background: var(--glas);
  }
  .zelle.leer::before {
    content: '';
    position: absolute;
    inset: 0.35rem 0.2rem;
    border-radius: 0.6rem;
    background: var(--glas);
  }

  /* Neue Runde: eine Zeile in Kartenoptik */
  .neue-runde {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 3.25rem;
    margin-top: 0.75rem;
    padding: 0 0.9rem;
    border: 0;
    border-radius: 1.375rem;
    background: var(--karte);
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
    text-align: left;
  }
  .neue-runde:active {
    background: var(--glas);
  }
  .plus {
    flex: 0 0 1.75rem;
    height: 1.75rem;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--glas);
    font-size: 1.2rem;
    font-weight: 700;
    line-height: 1;
  }

  /* Schwebende Leiste wie in den anderen Spielen */
  .aktionen {
    position: sticky;
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 1rem 0 calc(0.75rem + env(safe-area-inset-bottom));
    padding: 0.45rem 0.45rem 0.45rem 1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1.9rem;
    background: color-mix(in srgb, var(--karte-hoch) 92%, transparent);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
    box-shadow: 0 0.25rem 1.2rem rgb(0 0 0 / 0.08);
  }
  .stand {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-weight: 600;
    line-height: 1.2;
  }
  .beenden svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
