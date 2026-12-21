<!-- Ein Würfelblock-Spiel (Kniffel, Kniffel Extreme): erst die Aufstellung, dann der Block. -->
<script lang="ts">
  import Aufstellung from '../../lib/Aufstellung.svelte'
  import Block from './Block.svelte'
  import type { WurfblockZustand } from './zustand.svelte'

  let {
    zustand,
    akzent,
    akzentHell,
  }: {
    zustand: WurfblockZustand
    /** Akzentfarbe des Spiels, wie seine Kachel im Startmenü */
    akzent: string
    /** dieselbe Farbe, durchscheinend (Hintergrund der Spalte am Zug) */
    akzentHell: string
  } = $props()
</script>

<div class="spiel" style:--akzent={akzent} style:--akzent-hell={akzentHell}>
  {#if zustand.speichertNicht}
    <p class="warnung" role="status">
      Dieser Browser speichert die Partie gerade nicht. Schließt du die App, geht sie verloren.
    </p>
  {/if}

  <!-- Bis der Speicher gelesen ist (meist wenige Millisekunden), nichts zeigen statt kurz die Aufstellung. -->
  {#if zustand.geladen}
    {#if zustand.stand}
      <Block {zustand} stand={zustand.stand} />
    {:else}
      <Aufstellung letzteNamen={zustand.letzteNamen} onstarten={(namen) => zustand.starten(namen)}>
        Ein Handy für alle: einfach herumreichen. Wer lieber am eigenen Handy spielt, trägt nur sich
        selbst ein.
      </Aufstellung>
    {/if}
  {/if}
</div>

<style>
  /* Akzent als Schrift auf Papier/Karte: im Dunkeln aufgehellt, sonst zu wenig Kontrast.
     Flächen in --akzent (mit weißer Schrift) bleiben in beiden Schemata gleich. */
  .spiel {
    --akzent-schrift: var(--akzent);
  }
  :global([data-schema='dunkel']) .spiel {
    --akzent-schrift: color-mix(in srgb, var(--akzent), white 40%);
  }
</style>
