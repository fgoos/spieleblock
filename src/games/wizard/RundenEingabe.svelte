<!--
  Eine Wizard-Runde eingeben: erst die Ansagen, nach dem Spielen die Stiche (vorbelegt mit den
  Ansagen – meist ändert man nur, wer danebenlag). Je Spieler ein Plus/Minus-Regler 0 … Karten.
  Wird für jeden Schritt neu angelegt ({#key} in SpielWizard), daher eigener Zustand.
-->
<script lang="ts">
  let {
    art,
    runde,
    von,
    spieler,
    geber,
    start,
    onweiter,
  }: {
    art: 'ansagen' | 'stiche'
    runde: number
    von: number
    spieler: readonly string[]
    /** Index des Gebers */
    geber: number
    start: readonly number[]
    onweiter: (werte: number[]) => void
  } = $props()

  // svelte-ignore state_referenced_locally
  let werte = $state([...start])
  const summe = $derived(werte.reduce((a, b) => a + b, 0))
  const stimmt = $derived(art === 'ansagen' || summe === runde)
</script>

<section class="runde" aria-labelledby="runde-titel">
  <header>
    <h2 id="runde-titel">Runde {runde} <span class="von">von {von}</span></h2>
    <span class="karten">{runde} {runde === 1 ? 'Karte' : 'Karten'}</span>
  </header>
  <p class="frage">
    {art === 'ansagen' ? 'Wie viele Stiche sagt jeder an?' : 'Wie viele Stiche hat jeder bekommen?'}
    <span class="geber">Gibt: {spieler[geber]}</span>
  </p>

  <ul>
    {#each spieler as name, i (i)}
      <li>
        <span class="name">{name}</span>
        <button
          class="regler"
          aria-label="{name}: eins weniger"
          disabled={werte[i] <= 0}
          onclick={() => (werte[i] -= 1)}>−</button
        >
        <output class="wert" aria-label="{name}: {werte[i]}">{werte[i]}</output>
        <button
          class="regler"
          aria-label="{name}: eins mehr"
          disabled={werte[i] >= runde}
          onclick={() => (werte[i] += 1)}>+</button
        >
      </li>
    {/each}
  </ul>

  <p class="summe" class:falsch={!stimmt}>
    {#if art === 'ansagen'}
      Zusammen angesagt: {summe} von {runde} Stichen{summe === runde ? ' – geht für alle auf' : ''}
    {:else if stimmt}
      Stiche: {summe} von {runde} ✓
    {:else}
      Stiche: {summe} von {runde} – zusammen müssen es {runde} sein
    {/if}
  </p>

  <button class="weiter" disabled={!stimmt} onclick={() => onweiter([...werte])}>
    {art === 'ansagen' ? 'Ansagen bestätigen' : 'Runde abschließen'}
  </button>
</section>

<style>
  .runde {
    display: grid;
    gap: 0.6rem;
    margin: 0.9rem 0 0;
    padding: 1rem 1rem 1.1rem;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
  }
  h2 {
    margin: 0;
    font-size: 1.25rem;
  }
  .von {
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .karten {
    flex: none;
    padding: 0.15rem 0.65rem;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font-size: 0.85rem;
    font-weight: 700;
  }
  .frage {
    margin: 0;
    color: var(--tinte-leise);
  }
  .geber {
    display: block;
    font-size: 0.85rem;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 2.5rem auto;
    align-items: center;
    gap: 0.4rem;
    min-height: 3.25rem;
  }
  li + li {
    border-top: 1px solid var(--linie);
  }
  .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .regler {
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--glas-rand);
    border-radius: 50%;
    background: var(--glas);
    color: inherit;
    font: inherit;
    font-size: 1.3rem;
    font-weight: 700;
    line-height: 1;
  }
  .regler:disabled {
    opacity: 0.35;
  }
  .regler:not(:disabled):active {
    transform: scale(0.94);
  }
  .wert {
    font-size: 1.4rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .summe {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
  }
  .summe.falsch {
    color: var(--hinweis-schrift);
  }
  .weiter {
    min-height: 3.25rem;
    border: 0;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font: inherit;
    font-size: 1.05rem;
    font-weight: 700;
  }
  .weiter:disabled {
    opacity: 0.45;
  }
</style>
