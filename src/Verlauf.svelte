<!--
  „Verlauf & Bestenliste" als Vollbild-Fenster (wie Anleitung und Spielerliste): je Spiel eine
  Bestenliste (Siege, Partien, Schnitt, Rekord) und die letzten Partien. Einträge kommen von den
  Spielen selbst (lib/verlauf.svelte.ts); hier lassen sie sich nur ansehen und löschen.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { SPIELE } from './games'
  import Avatar from './lib/Avatar.svelte'
  import { kartei } from './lib/spielerkartei.svelte'
  import { bestenliste, type Eintrag, eintraegeVon } from './lib/verlauf'
  import { verlauf } from './lib/verlauf.svelte'

  /** So viele Partien stehen unter „Letzte Partien"; ältere zählen in der Bestenliste mit. */
  const SICHTBAR = 50

  let dialog: HTMLDialogElement
  let gewaehlt = $state<string | null>(null)

  const spiele = $derived(SPIELE.filter((s) => verlauf.eintraege.some((e) => e.spiel === s.id)))
  const aktiv = $derived(spiele.find((s) => s.id === gewaehlt) ?? spiele[0])
  const eintraege = $derived(aktiv ? eintraegeVon(verlauf.eintraege, aktiv.id) : [])
  const liste = $derived(bestenliste(eintraege))
  const wenigerGewinnt = $derived(eintraege.length > 0 && eintraege.every((e) => e.wenigerGewinnt))

  const datum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
  const zahl = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 })
  const nachPlatz = (e: Eintrag) => [...e.spieler].sort((a, b) => a.platz - b.platz)

  onMount(() => dialog.showModal())

  function loeschen(e: Eintrag) {
    if (confirm(`Partie vom ${datum.format(e.datum)} aus dem Verlauf löschen? Sie zählt dann auch nicht mehr in der Bestenliste.`)) {
      verlauf.zurueckziehen(e.id)
    }
  }
</script>

<dialog
  bind:this={dialog}
  class="verlauf-dialog"
  onclose={() => (verlauf.offen = false)}
  aria-labelledby="verlauf-titel"
>
  <header>
    <h2 id="verlauf-titel">Verlauf &amp; Bestenliste</h2>
    <button class="fertig" onclick={() => dialog.close()}>Fertig</button>
  </header>

  <div class="flaeche">
    {#if !aktiv}
      <p class="erklaerung">
        Noch keine fertige Partie. Fertige Partien landen hier von selbst: Kniffel und Qwixx am
        Spielende, Zähler und Rundenliste beim Beenden.
      </p>
    {:else}
      {#if spiele.length > 1}
        <div class="spiele" role="group" aria-label="Spiel">
          {#each spiele as s (s.id)}
            <button class="spiel-wahl" aria-pressed={s.id === aktiv.id} onclick={() => (gewaehlt = s.id)}>{s.name}</button>
          {/each}
        </div>
      {/if}

      <h3>Bestenliste {aktiv.name}</h3>
      <div class="bestenliste-rahmen">
        <table class="bestenliste">
          <thead>
            <tr>
              <th scope="col">Spieler</th>
              <th scope="col" class="zahl">Siege</th>
              <th scope="col" class="zahl">Partien</th>
              <th scope="col" class="zahl">Schnitt</th>
              <th scope="col" class="zahl">Rekord</th>
            </tr>
          </thead>
          <tbody>
            {#each liste as b (b.name)}
              {@const bekannt = kartei.finde(b.name)}
              <tr>
                <th scope="row">
                  <span class="wer">
                    {#if bekannt}<Avatar name={bekannt.name} farbe={bekannt.farbe} symbol={bekannt.symbol} />{/if}
                    <span class="name">{b.name}</span>
                  </span>
                </th>
                <td class="zahl" data-titel="Siege">{b.siege ?? '–'}</td>
                <td class="zahl" data-titel="Partien">{b.partien}</td>
                <td class="zahl" data-titel="Schnitt">{zahl(b.schnitt)}</td>
                <td class="zahl" data-titel="Rekord">{b.rekord}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="erklaerung">
        Siege zählen nur in Partien gegen andere; bei Gleichstand bekommen alle Ersten einen Sieg.
        {#if wenigerGewinnt}Hier gewinnt, wer am wenigsten hat: Rekord ist die niedrigste Punktzahl.{/if}
      </p>

      <h3>Letzte Partien</h3>
      <ul class="partien">
        {#each eintraege.slice(0, SICHTBAR) as e (e.id)}
          <li>
            <div class="partie-kopf">
              <time datetime={new Date(e.datum).toISOString()}>{datum.format(e.datum)}</time>
              <button class="weg" aria-label="Partie vom {datum.format(e.datum)} löschen" onclick={() => loeschen(e)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
              </button>
            </div>
            <ol class="ergebnis">
              {#each nachPlatz(e) as s, i (i)}
                <li class:sieg={s.platz === 1 && e.spieler.length > 1}>
                  <span class="platz">{s.platz}.</span>
                  <span class="name">{s.name}</span>
                  <span class="punkte">{s.punkte}</span>
                </li>
              {/each}
            </ol>
          </li>
        {/each}
      </ul>
      {#if eintraege.length > SICHTBAR}
        <p class="erklaerung">… und {eintraege.length - SICHTBAR} ältere Partien (zählen in der Bestenliste mit).</p>
      {/if}
    {/if}
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: min(40rem, 100%);
    height: 100dvh;
    max-height: 100dvh;
    margin: 0 auto;
    padding: 0;
    border: 0;
    background: var(--papier);
    color: inherit;
    overflow: hidden;
  }
  dialog[open] {
    display: flex;
    flex-direction: column;
  }
  dialog::backdrop {
    background: var(--papier);
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: calc(0.6rem + env(safe-area-inset-top)) calc(0.75rem + env(safe-area-inset-right)) 0.6rem
      calc(1rem + env(safe-area-inset-left));
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 1.1rem;
  }
  .fertig {
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    color: var(--tisch);
    font: inherit;
    font-weight: 700;
  }
  .flaeche {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem calc(1rem + env(safe-area-inset-right)) calc(2rem + env(safe-area-inset-bottom))
      calc(1rem + env(safe-area-inset-left));
  }
  h3 {
    margin: 0.75rem 0 0 0.25rem;
    font-size: 1.1rem;
    font-weight: 600;
  }
  .erklaerung {
    margin: 0 0.25rem;
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }

  /* Spiel wählen */
  .spiele {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .spiel-wahl {
    min-height: 2.5rem;
    padding: 0 0.9rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    color: inherit;
    font: inherit;
    font-weight: 600;
  }
  .spiel-wahl[aria-pressed='true'] {
    border-color: var(--tisch);
    background: var(--tisch);
    color: var(--auf-tisch);
  }

  /* Bestenliste als Karte */
  .bestenliste {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    border-radius: 1.375rem;
    background: var(--karte);
    overflow: hidden;
    font-variant-numeric: tabular-nums;
  }
  .bestenliste th,
  .bestenliste td {
    padding: 0.6rem 0.4rem;
    border-bottom: 1px solid var(--linie);
    text-align: left;
  }
  .bestenliste tbody tr:last-child > * {
    border-bottom: 0;
  }
  .bestenliste tr > :first-child {
    padding-left: 0.9rem;
  }
  .bestenliste tr > :last-child {
    padding-right: 0.9rem;
  }
  .bestenliste thead th {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  /* Zahlenspalten nur so breit wie nötig; der Name bekommt den Rest */
  .bestenliste .zahl {
    width: 1%;
    white-space: nowrap;
    text-align: right;
  }
  .bestenliste td {
    font-weight: 600;
  }
  .wer {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }
  .wer .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bestenliste tbody th {
    max-width: 0;
    width: 100%;
  }

  /* Schmal (große Schrift, kleines Handy): je Spieler der Name oben, die vier Werte darunter */
  .bestenliste-rahmen {
    container: bestenliste / inline-size;
  }
  @container bestenliste (max-width: 20rem) {
    .bestenliste thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .bestenliste,
    .bestenliste tbody {
      display: block;
    }
    .bestenliste tr {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.2rem 0.5rem;
      padding: 0.65rem 0.9rem;
      border-bottom: 1px solid var(--linie);
    }
    .bestenliste tbody tr:last-child {
      border-bottom: 0;
    }
    .bestenliste tr > * {
      padding: 0 !important;
      border: 0 !important;
    }
    .bestenliste tbody th {
      grid-column: 1 / -1;
      width: auto;
      max-width: none;
      padding-bottom: 0.25rem !important;
    }
    .bestenliste .zahl {
      width: auto;
      text-align: left;
    }
    .bestenliste td::before {
      content: attr(data-titel);
      display: block;
      font-size: 0.7rem;
      font-weight: 500;
      color: var(--tinte-leise);
    }
  }

  /* Letzte Partien als Karten */
  .partien {
    display: grid;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .partien > li {
    padding: 0.6rem 0.6rem 0.75rem 1rem;
    border-radius: 1.1rem;
    background: var(--karte);
  }
  .partie-kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }
  .weg {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--tinte-leise);
  }
  .weg:active {
    background: var(--glas);
  }
  .weg svg {
    width: 1.15rem;
    height: 1.15rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ergebnis {
    display: grid;
    gap: 0.15rem;
    margin: 0;
    padding: 0 0.4rem 0 0;
    list-style: none;
  }
  .ergebnis li {
    display: grid;
    grid-template-columns: 1.75rem minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 0.4rem;
  }
  .ergebnis .platz {
    color: var(--tinte-leise);
  }
  .ergebnis .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ergebnis .punkte {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .ergebnis .sieg {
    font-weight: 800;
  }
  .ergebnis .sieg .platz {
    color: inherit;
  }
</style>
