<!--
  Einfacher Zähler im Look „Glas & Karten": je Spieler eine Zeile mit Minus, Punkten und Plus,
  darüber die Schrittweite, unten die schwebende Leiste (Stand, Rückgängig, Beenden).
  Gerechnet wird in regeln.ts, gespeichert in zustand.svelte.ts.
-->
<script lang="ts">
  import Aufstellung from '../../lib/Aufstellung.svelte'
  import { beschreibe, SCHRITTE } from './regeln'
  import { spielZaehler as z } from './zustand.svelte'

  const zaehlung = $derived(z.zaehlung)
  const letzter = $derived(zaehlung?.verlauf.at(-1))
  const mehrere = $derived((zaehlung?.spieler.length ?? 0) > 1)
  /** Platz 1 wird erst hervorgehoben, wenn nicht alle gleichauf sind. */
  const jemandVorn = $derived(z.plaetze.some((p) => p > 1))

  function beenden() {
    if (confirm(z.status ? 'Zählung beenden? Das Ergebnis kommt in den Spielverlauf.' : 'Zählung beenden?')) z.beenden()
  }
</script>

<!-- Spielfarbe: als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<div class="spiel" style:--akzent="#1f6f8b" style:--akzent-hell="rgb(31 111 139 / 0.12)">
  {#if z.speichertNicht}
    <p class="warnung" role="status">
      Dieser Browser speichert gerade nicht. Schließt du die App, gehen die Punkte verloren.
    </p>
  {/if}

  {#if z.geladen}
    {#if zaehlung}
      <div class="schritte">
        <span id="schritt-titel">Schrittweite</span>
        <div class="segment" role="group" aria-labelledby="schritt-titel">
          {#each SCHRITTE as s (s)}
            <button class="schritt" aria-pressed={z.schritt === s} onclick={() => z.setzeSchritt(s)}>{s}</button>
          {/each}
        </div>
      </div>

      <ol class="liste">
        {#each zaehlung.spieler as name, i (i)}
          <li class="zeile">
            <span class="wer">
              <span class="name">{name}</span>
              {#if mehrere}
                <span class="platz" class:vorn={z.plaetze[i] === 1 && jemandVorn}
                  ><span class="sr-only">Platz </span>{z.plaetze[i]}.</span
                >
              {/if}
            </span>
            <button class="minus" aria-label="{name} minus {z.schritt}" onclick={() => z.zaehle(i, -1)}
              >−{z.schritt}</button
            >
            <span class="punkte" aria-live="polite">{z.punkte[i]}</span>
            <button class="plus" aria-label="{name} plus {z.schritt}" onclick={() => z.zaehle(i, 1)}
              >+{z.schritt}</button
            >
          </li>
        {/each}
      </ol>

      <div class="aktionen">
        <p class="stand">{z.status ?? 'Noch nichts gezählt'}</p>
        <div class="knoepfe">
          <button class="rueckgaengig" disabled={!letzter} onclick={() => z.rueckgaengig()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
            <span class="rueck-text">
              Rückgängig
              {#if letzter}<small>{beschreibe(zaehlung, letzter)}</small>{/if}
            </span>
          </button>
          <button class="glasknopf beenden" aria-label="Zählung beenden" onclick={beenden}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 21V4" />
              <path d="M5 4h13l-2.5 4.5L18 13H5" />
            </svg>
          </button>
        </div>
      </div>
    {:else}
      <Aufstellung letzteNamen={z.letzteNamen} onstarten={(namen) => z.starten(namen)}>
        Ein Handy für alle zum Mitzählen, zum Beispiel bei Karten- oder Brettspielen.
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

  /* Schrittweite als Segment-Schalter */
  .schritte {
    display: grid;
    gap: 0.45rem;
    margin: 0.9rem 0 0;
  }
  .schritte > span {
    margin-left: 0.25rem;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .segment {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.2rem;
    padding: 0.2rem;
    border-radius: 999px;
    background: var(--glas);
  }
  .schritt {
    min-height: 2.5rem;
    border: 0;
    border-radius: 999px;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .schritt[aria-pressed='true'] {
    background: var(--akzent);
    color: #fff;
    font-weight: 800;
  }

  /* Die Zeilen auf einer Karte */
  .liste {
    container: zaehler / inline-size;
    margin: 0.9rem 0 0;
    padding: 0;
    border-radius: 1.375rem;
    background: var(--karte);
    list-style: none;
  }
  .zeile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto auto;
    grid-template-areas: 'wer minus punkte plus';
    align-items: center;
    gap: 0.5rem;
    min-height: 4.25rem;
    padding: 0.5rem 0.7rem 0.5rem 1rem;
  }
  .zeile + .zeile {
    border-top: 1px solid var(--linie);
  }
  /* Schmal (große Schrift, kleines Handy): Name oben, Knöpfe darunter */
  @container zaehler (max-width: 20rem) {
    .zeile {
      grid-template-areas: 'wer wer wer wer' '. minus punkte plus';
    }
  }
  .wer {
    grid-area: wer;
    display: grid;
    min-width: 0;
    line-height: 1.2;
  }
  .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .platz {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .platz.vorn {
    font-weight: 800;
    color: var(--akzent-schrift);
  }
  .punkte {
    grid-area: punkte;
    min-width: 3.5rem;
    font-size: 1.6rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .minus,
  .plus {
    min-width: 3.25rem;
    min-height: 3rem;
    padding: 0 0.6rem;
    border-radius: 999px;
    font: inherit;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .minus {
    grid-area: minus;
    border: 1px solid var(--glas-rand);
    background: var(--glas);
    color: inherit;
  }
  .plus {
    grid-area: plus;
    border: 0;
    background: var(--akzent);
    color: #fff;
  }
  .minus:active,
  .plus:active {
    transform: scale(0.95);
  }

  /* Schwebende Leiste wie im Würfelblock */
  .aktionen {
    position: sticky;
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
    z-index: 4;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4rem 0.5rem;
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
    flex: 1 1 6rem;
    min-width: 0;
    margin: 0;
    font-weight: 600;
    line-height: 1.2;
  }
  .knoepfe {
    flex: 0 1 auto;
    display: flex;
    gap: 0.4rem;
    min-width: 0;
    margin-left: auto;
  }
  .rueckgaengig {
    flex: 0 1 auto;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    max-width: 11rem;
    min-height: 2.75rem;
    padding: 0.25rem 1rem 0.25rem 0.8rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1.4rem;
    background: var(--glas);
    color: var(--tinte);
    font: inherit;
    font-weight: 600;
    line-height: 1.15;
  }
  .rueckgaengig svg {
    flex: none;
    width: 1.1rem;
    height: 1.1rem;
    fill: none;
    stroke: var(--tisch);
    stroke-width: 2.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .rueck-text {
    display: grid;
    min-width: 0;
    text-align: left;
  }
  .rueckgaengig small {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--tinte-leise);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rueckgaengig:disabled {
    opacity: 0.45;
  }
  .beenden svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
