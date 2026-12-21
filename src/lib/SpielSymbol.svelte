<!--
  Kleines Symbol je Spiel (Startmenü). Strichzeichnung in der Hauptfarbe; ein neues Spiel bekommt
  hier eine eigene Art oder nutzt eine vorhandene.
-->
<script lang="ts" module>
  export type SymbolArt = 'wuerfel5' | 'wuerfel6' | 'reihen' | 'plusminus' | 'liste' | 'karten' | 'phasen'
</script>

<script lang="ts">
  let { art }: { art: SymbolArt } = $props()

  const AUGEN: Record<'wuerfel5' | 'wuerfel6', [number, number][]> = {
    wuerfel5: [[9.5, 9.5], [20.5, 9.5], [15, 15], [9.5, 20.5], [20.5, 20.5]],
    wuerfel6: [[10, 9], [20, 9], [10, 15], [20, 15], [10, 21], [20, 21]],
  }
</script>

<svg class="symbol" viewBox="0 0 30 30" aria-hidden="true">
  {#if art === 'karten'}
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
      <rect x="4" y="7" width="14" height="19" rx="2.5" transform="rotate(-12 11 16.5)" />
      <rect x="12" y="4" width="14" height="19" rx="2.5" transform="rotate(10 19 13.5)" />
    </g>
  {:else if art === 'phasen'}
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <rect x="3" y="3" width="24" height="24" rx="6" />
      <path d="M8 21V13M13 21V10M18 21V7M23 21V5" stroke-width="2.4" />
    </g>
  {:else if art === 'liste'}
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <rect x="3" y="3" width="24" height="24" rx="6" />
      <path d="M3 11h24M3 19h24M11 3v24" stroke-width="1.6" />
    </g>
  {:else if art === 'plusminus'}
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <rect x="3" y="3" width="24" height="24" rx="6" />
      <path d="M7 15h7M10.5 11.5v7M17 15h6.5" stroke-width="2.2" />
    </g>
  {:else if art === 'reihen'}
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <path d="M4 7.5h22M4 13h22M4 18.5h22M4 24h22" />
      <path d="M8 5l3 5M11 5l-3 5M19 15.5l3 5M22 15.5l-3 5" stroke-width="1.6" />
    </g>
  {:else}
    <rect x="3" y="3" width="24" height="24" rx="6" fill="none" stroke="currentColor" stroke-width="2" />
    {#each AUGEN[art] as [x, y] (`${x}-${y}`)}
      <circle cx={x} cy={y} r={art === 'wuerfel5' ? 1.6 : 1.5} fill="currentColor" />
    {/each}
  {/if}
</svg>

<style>
  .symbol {
    flex: none;
    width: 2rem;
    height: 2rem;
    color: var(--tisch);
  }
</style>
