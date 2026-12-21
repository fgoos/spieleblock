<!-- Erscheint, sobald alle Blöcke voll sind. Rückgängig bleibt möglich (unten). -->
<script lang="ts">
  import { onMount } from 'svelte'
  import type { Partie } from './partie'
  import type { WurfblockZustand } from './zustand.svelte'

  let { zustand, partie }: { zustand: WurfblockZustand; partie: Partie } = $props()

  const liste = $derived(zustand.logik.endstand(partie))
  let karte: HTMLElement

  // Das letzte Feld wird oft weit unten eingetragen: Ergebnis ins Bild holen.
  onMount(() => karte.scrollIntoView({ behavior: 'smooth', block: 'start' }))
</script>

<section class="endstand" bind:this={karte} aria-labelledby="endstand-titel" aria-live="polite">
  <h2 id="endstand-titel">{liste.length > 1 ? 'Endstand' : 'Ergebnis'}</h2>
  <ol>
    {#each liste as eintrag (eintrag.spieler)}
      <li class:sieg={eintrag.platz === 1 && liste.length > 1}>
        <span class="platz">{eintrag.platz}.</span>
        <span class="name">{eintrag.name}</span>
        <span class="punkte">{eintrag.punkte}</span>
      </li>
    {/each}
  </ol>
  <div class="knoepfe">
    <button class="haupt" onclick={() => zustand.starten(zustand.letzteNamen)}>Nochmal spielen</button>
    <button onclick={() => zustand.beenden()}>Andere Spieler</button>
  </div>
</section>

<style>
  .endstand {
    display: grid;
    gap: 0.75rem;
    margin: 1rem 0;
    padding: 1rem;
    border: 2px solid var(--akzent);
    border-radius: 1rem;
    background: var(--karte);
    scroll-margin-top: calc(var(--kopf-hoehe) + 0.5rem);
  }
  h2 {
    margin: 0;
    font-size: 1.25rem;
  }
  ol {
    display: grid;
    gap: 0.35rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 2rem 1fr auto;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 1.05rem;
  }
  .sieg {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--akzent-schrift);
  }
  .platz {
    color: var(--tinte-leise);
  }
  .sieg .platz {
    color: inherit;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .punkte {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .knoepfe {
    display: flex;
    gap: 0.5rem;
  }
  button {
    flex: 1;
    min-height: 3rem;
    border: 1px solid var(--linie);
    border-radius: 0.8rem;
    background: none;
    font: inherit;
    font-weight: 700;
    color: inherit;
  }
  .haupt {
    border-color: var(--akzent);
    background: var(--akzent);
    color: #fff;
  }
</style>
