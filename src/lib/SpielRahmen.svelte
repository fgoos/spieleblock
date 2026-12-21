<script lang="ts">
  import type { Component, Snippet } from 'svelte'
  import { anleitung } from './anleitung.svelte'
  import AnleitungDialog from './AnleitungDialog.svelte'
  import { zurueckZumStart } from './navigation'

  let {
    titel,
    anleitung: inhalt,
    children,
  }: { titel: string; anleitung?: Component; children: Snippet } = $props()

  // Wer das Spiel verlässt, findet beim nächsten Spiel keine offene Anleitung vor.
  $effect(() => () => anleitung.schliesse())
</script>

<!-- Kopfzeile im Look „Glas & Karten": runde Glasknöpfe links und rechts, Titel in der Mitte -->
<header class="spielkopf">
  <button class="glasknopf zurueck" aria-label="Zurück zu den Spielen" onclick={zurueckZumStart}>
    <svg viewBox="0 0 12 20" aria-hidden="true">
      <path d="M10 2 2 10l8 8" />
    </svg>
  </button>
  <h1>{titel}</h1>
  {#if inhalt}
    <button class="glasknopf frage" aria-label="Anleitung {titel}" onclick={() => anleitung.zeige()}>?</button>
  {/if}
</header>

<main class="seite">
  {@render children()}
</main>

{#if inhalt && anleitung.offen}
  <AnleitungDialog {titel} {inhalt} />
{/if}

<style>
  .spielkopf {
    position: sticky;
    top: 0;
    z-index: 5;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    /* feste Höhe, damit Inhalte (z. B. Spaltenköpfe) genau darunter stehen bleiben können */
    height: var(--kopf-hoehe);
    padding: env(safe-area-inset-top) calc(0.75rem + env(safe-area-inset-right)) 0
      calc(0.75rem + env(safe-area-inset-left));
    /* leicht durchscheinend, wie Glas über dem Inhalt */
    background: color-mix(in srgb, var(--papier) 86%, transparent);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
  }
  h1 {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 600;
    text-align: center;
  }
  .zurueck {
    justify-self: start;
  }
  .zurueck svg {
    width: 0.75rem;
    height: 1.25rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .frage {
    justify-self: end;
  }
</style>
