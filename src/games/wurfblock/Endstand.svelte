<!-- Erscheint, sobald alle Blöcke voll sind. Rückgängig bleibt möglich (unten). -->
<script lang="ts">
  import { onMount } from 'svelte'
  import { verlauf } from '../../lib/verlauf.svelte'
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
  <button class="zum-verlauf" onclick={() => (verlauf.offen = true)}>Verlauf &amp; Bestenliste ansehen</button>
</section>

<style>
  /* Karte im Look „Glas & Karten": Rangliste, darunter zwei runde Knöpfe */
  .endstand {
    display: grid;
    gap: 0.9rem;
    margin: 0.75rem 0 0;
    padding: 1.1rem 1.1rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
    scroll-margin-top: calc(var(--kopf-hoehe) + 0.5rem);
  }
  h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
  }
  ol {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 2rem 1fr auto;
    align-items: baseline;
    gap: 0.5rem;
    padding: 0.55rem 0;
    font-size: 1.05rem;
  }
  li + li {
    border-top: 1px solid var(--linie);
  }
  .sieg {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--akzent-schrift);
  }
  .platz {
    color: var(--tinte-leise);
    font-variant-numeric: tabular-nums;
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
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  /* nebeneinander, wenn beide ganz hineinpassen, sonst untereinander */
  button {
    flex: 1 1 auto;
    min-height: 3rem;
    white-space: nowrap;
    padding: 0 1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    font: inherit;
    font-weight: 700;
    color: inherit;
  }
  .haupt {
    border-color: var(--akzent);
    background: var(--akzent);
    color: #fff;
  }
  button:active {
    transform: scale(0.98);
  }
  .zum-verlauf {
    flex: none;
    min-height: 2.75rem;
    border: 0;
    background: none;
    color: var(--tisch);
    font-weight: 600;
  }
</style>
