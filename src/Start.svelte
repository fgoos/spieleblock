<!--
  Startmenü im Look „Glas & Karten" (E21): oben gespeicherte Partien zum Weiterspielen,
  darunter alle Spiele als Kacheln.
-->
<script lang="ts">
  import { APP } from './app-info'
  import { SPIELE } from './games'
  import SpielSymbol from './lib/SpielSymbol.svelte'
  import { EINSTELLUNGEN_LINK, spielLink } from './lib/route'
  import { verlauf } from './lib/verlauf.svelte'
  import { versionText } from './lib/version'

  // Spiele mit gespeicherter Partie (läuft noch oder Endstand) stehen oben; Antippen setzt sie fort.
  const gespeichert = $derived(SPIELE.filter((spiel) => spiel.zustand?.status))
</script>

<main class="seite start">
  <header>
    <a class="glasknopf zahnrad" href={EINSTELLUNGEN_LINK} aria-label="Einstellungen">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <mask id="zahnrad-loch">
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="12" r="3.2" fill="black" />
        </mask>
        <g fill="currentColor" mask="url(#zahnrad-loch)">
          {#each [0, 45, 90, 135] as winkel (winkel)}
            <rect x="10" y="1.5" width="4" height="21" rx="1.2" transform="rotate({winkel} 12 12)" />
          {/each}
          <circle cx="12" cy="12" r="7.6" />
        </g>
      </svg>
    </a>
    <h1>{APP.name}</h1>
  </header>

  {#if gespeichert.length > 0}
    <section aria-labelledby="titel-weiter">
      <h2 class="abschnitt" id="titel-weiter">Weiterspielen</h2>
      <div class="liste">
        {#each gespeichert as spiel (spiel.id)}
          <a class="weiter" href={spielLink(spiel.id)}>
            <SpielSymbol art={spiel.symbol} />
            <span class="text">
              <span class="name">{spiel.name}</span>
              <span class="status">{spiel.zustand?.status}</span>
            </span>
            <svg class="pfeil" viewBox="0 0 10 16" aria-hidden="true">
              <path d="M2 2l6 6-6 6" />
            </svg>
          </a>
        {/each}
      </div>
    </section>
  {/if}

  <section aria-labelledby="titel-spiele">
    <h2 class="abschnitt" id="titel-spiele">Spiele</h2>
    <nav class="kacheln" aria-labelledby="titel-spiele">
      {#each SPIELE as spiel (spiel.id)}
        <a class="kachel" href={spielLink(spiel.id)}>
          <SpielSymbol art={spiel.symbol} />
          <span class="name">{spiel.name}</span>
          <span class="untertitel">{spiel.untertitel}</span>
          <span class="spielweise">{spiel.spielweise}</span>
        </a>
      {/each}
    </nav>
  </section>

  <section aria-labelledby="titel-verlauf">
    <h2 class="abschnitt" id="titel-verlauf">Verlauf</h2>
    <button class="verlauf-knopf" onclick={() => (verlauf.offen = true)}>
      <svg class="pokal" viewBox="0 0 30 30" aria-hidden="true">
        <path d="M9 4h12v7a6 6 0 0 1-12 0zM9 7H5v2a4 4 0 0 0 4 4M21 7h4v2a4 4 0 0 1-4 4M15 17v5M10 26h10M12 22h6v4h-6z" />
      </svg>
      <span class="text">
        <span class="name">Verlauf &amp; Bestenliste</span>
        <span class="untertext"
          >{verlauf.eintraege.length === 0
            ? 'Noch keine fertige Partie'
            : `${verlauf.eintraege.length} ${verlauf.eintraege.length === 1 ? 'Partie' : 'Partien'}`}</span
        >
      </span>
      <svg class="pfeil" viewBox="0 0 10 16" aria-hidden="true">
        <path d="M2 2l6 6-6 6" />
      </svg>
    </button>
  </section>

  <footer>Version {versionText}</footer>
</main>

<style>
  .start {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    min-height: 100dvh;
  }
  header {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding-top: calc(0.75rem + env(safe-area-inset-top));
  }
  .zahnrad {
    align-self: flex-end;
  }
  h1 {
    margin: 0 0 0 0.25rem;
    font-size: 2.125rem;
    font-weight: 700;
    line-height: 1.15;
  }

  /* Weiterspielen: eine Karte, je Partie eine Zeile */
  .liste {
    border-radius: 1.375rem;
    background: var(--karte);
    overflow: hidden;
  }
  .weiter {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    min-height: 4.5rem;
    padding: 0.6rem 1rem;
    color: inherit;
    text-decoration: none;
  }
  .weiter + .weiter {
    border-top: 1px solid var(--linie);
  }
  .weiter:active {
    background: var(--glas);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 0.15rem;
  }
  .weiter .name {
    font-size: 1.0625rem;
    font-weight: 600;
  }
  .status {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--tisch);
  }
  /* Verlauf: dieselbe Zeile wie „Weiterspielen", als eigene Karte */
  .verlauf-knopf {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    width: 100%;
    min-height: 4.5rem;
    padding: 0.6rem 1rem;
    color: inherit;
    border: 0;
    border-radius: 1.375rem;
    background: var(--karte);
    font: inherit;
    text-align: left;
  }
  .pokal {
    flex: none;
    width: 2rem;
    height: 2rem;
    fill: none;
    stroke: var(--tisch);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .verlauf-knopf:active {
    background: var(--glas);
  }
  .verlauf-knopf .name {
    font-size: 1.0625rem;
    font-weight: 600;
  }
  .untertext {
    font-size: 0.875rem;
    color: var(--tinte-leise);
  }
  .pfeil {
    flex: none;
    width: 0.55rem;
    height: 0.9rem;
    fill: none;
    stroke: var(--tinte-leise);
    stroke-width: 2;
    stroke-linecap: round;
  }

  /* Spiele: Kacheln zu zweit nebeneinander; bleibt eine übrig, nimmt sie die ganze Breite.
     Bei großer Schrift auf schmalem Handy untereinander. */
  .kacheln {
    container: kacheln / inline-size;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }
  @container kacheln (max-width: 19rem) {
    .kachel {
      grid-column: 1 / -1;
    }
  }
  .kachel {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-height: 10.5rem;
    padding: 1.1rem 1rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
    color: inherit;
    text-decoration: none;
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .kachel:active {
    transform: scale(0.98);
  }
  /* Die übrige Kachel liegt quer: Symbol links, Spielweise rechts */
  .kachel:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    min-height: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'symbol name weise' 'symbol untertitel weise';
    align-items: center;
    column-gap: 1rem;
    padding: 1rem;
  }
  .kachel:last-child:nth-child(odd) :global(.symbol) {
    grid-area: symbol;
    margin: 0;
  }
  .kachel:last-child:nth-child(odd) .name {
    grid-area: name;
    align-self: end;
  }
  .kachel:last-child:nth-child(odd) .untertitel {
    grid-area: untertitel;
    align-self: start;
  }
  .kachel:last-child:nth-child(odd) .spielweise {
    grid-area: weise;
    max-width: 6.5rem;
    margin: 0;
    padding: 0;
    text-align: right;
  }
  .kachel :global(.symbol) {
    margin-bottom: 0.6rem;
  }
  .kachel .name {
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.25;
  }
  .untertitel {
    font-size: 0.875rem;
    line-height: 1.3;
    color: var(--tinte-leise);
  }
  .spielweise {
    margin-top: auto;
    padding-top: 0.5rem;
    font-size: 0.8125rem;
    color: var(--tinte-leise);
  }

  footer {
    margin-top: auto;
    padding-bottom: calc(1rem + env(safe-area-inset-bottom));
    font-size: 0.8125rem;
    color: var(--tinte-leise);
    text-align: center;
  }
</style>
