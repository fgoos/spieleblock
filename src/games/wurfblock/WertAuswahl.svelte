<!--
  Auswahl beim Antippen eines Kästchens: nur Werte, die mit den Würfeln des Spiels möglich sind.
  Als <dialog> von unten (Bottom-Sheet); Escape, Tippen daneben und auf Android die
  Zurück-Geste schließen ihn.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { anleitung, regelAnker } from '../../lib/anleitung.svelte'
  import type { Regelwerk } from './regelwerk'

  let {
    regelwerk,
    spielerName,
    feld,
    aktuell,
    onwahl,
    onschliessen,
  }: {
    regelwerk: Regelwerk
    spielerName: string
    feld: string
    /** Wert, der schon im Feld steht (`undefined` = leer). */
    aktuell: number | undefined
    /** `null` = Feld leeren. */
    onwahl: (wert: number | null) => void
    onschliessen: () => void
  } = $props()

  let dialog: HTMLDialogElement
  const werte = $derived(regelwerk.erlaubteWerte(feld).filter((w) => w > 0))
  const augen = $derived(regelwerk.augenzahl[feld])
  const info = $derived(regelwerk.info[feld])

  onMount(() => dialog.showModal())

  function waehle(wert: number | null) {
    onwahl(wert)
    dialog.close()
  }

  /** Auswahl schließen und die Anleitung genau bei diesem Kästchen öffnen. */
  function mehrZurRegel() {
    dialog.close()
    anleitung.zeige(regelAnker(feld))
  }

  function beiKlick(e: MouseEvent) {
    // Tippen auf den abgedunkelten Hintergrund schließt (Escape geht ohnehin).
    if (e.target === dialog) dialog.close()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} onclose={onschliessen} onclick={beiKlick} aria-labelledby="auswahl-titel">
  <div class="inhalt">
    <header>
      <h2 id="auswahl-titel">{info.name}</h2>
      <span class="wer">{spielerName}</span>
    </header>
    <p class="hinweis">
      {info.hinweis}
      <button class="mehr" onclick={mehrZurRegel}>Mehr zur Regel</button>
    </p>

    <div class="werte" class:viele={werte.length > 6} class:einer={werte.length === 1}>
      {#each werte as wert (wert)}
        <button class="wert" class:aktuell={wert === aktuell} onclick={() => waehle(wert)}>
          {wert}
          {#if augen}<small>{wert / augen}×</small>{/if}
        </button>
      {/each}
    </div>

    <div class="unten">
      <button class="streichen" class:aktuell={aktuell === 0} onclick={() => waehle(0)}>
        Streichen <small>0 Punkte</small>
      </button>
      {#if aktuell !== undefined}
        <button class="leise" onclick={() => waehle(null)}>Feld leeren</button>
      {/if}
      <button class="leise" onclick={() => dialog.close()}>Abbrechen</button>
    </div>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: min(40rem, 100%);
    max-height: 92dvh;
    overflow-y: auto;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1.75rem 1.75rem 0 0;
    background: var(--karte);
    color: inherit;
    box-shadow: 0 -8px 32px rgb(0 0 0 / 0.18);
  }
  dialog::backdrop {
    background: var(--schleier);
  }
  .inhalt {
    display: grid;
    gap: 0.75rem;
    padding: 0.6rem calc(1rem + env(safe-area-inset-right)) calc(1rem + env(safe-area-inset-bottom))
      calc(1rem + env(safe-area-inset-left));
  }
  /* Griff oben, wie bei Blättern, die von unten kommen */
  .inhalt::before {
    content: '';
    justify-self: center;
    width: 2.5rem;
    height: 0.3rem;
    border-radius: 999px;
    background: var(--glas-rand);
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
  }
  h2 {
    margin: 0;
    font-size: 1.3rem;
  }
  .wer {
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font-weight: 700;
    max-width: 50%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .hinweis {
    margin: -0.25rem 0 0;
    color: var(--tinte-leise);
  }
  .mehr {
    margin-left: 0.25rem;
    padding: 0.35rem 0.1rem;
    border: 0;
    background: none;
    color: var(--tisch);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
  .werte {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.5rem;
  }
  .werte.viele {
    grid-template-columns: repeat(6, 1fr);
  }
  .werte.einer {
    grid-template-columns: 1fr;
  }
  button {
    font: inherit;
    color: inherit;
    border-radius: 0.9rem;
  }
  .wert {
    display: grid;
    place-content: center;
    min-height: 3.25rem;
    border: 1px solid transparent;
    background: var(--glas);
    font-size: 1.3rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }
  .wert small {
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .werte.einer .wert {
    min-height: 4rem;
    font-size: 1.6rem;
  }
  .unten {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .streichen {
    flex: 1 1 100%;
    min-height: 3.25rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: none;
    font-weight: 700;
  }
  .streichen small {
    font-weight: 400;
    color: var(--tinte-leise);
  }
  .leise {
    flex: 1;
    min-height: 3rem;
    border: 0;
    background: none;
    color: var(--tinte-leise);
    font-weight: 600;
  }
  .aktuell {
    border-color: var(--akzent);
    background: var(--akzent);
    color: #fff;
  }
  .aktuell small {
    color: rgb(255 255 255 / 0.85);
  }
  .wert:active,
  .streichen:active {
    transform: scale(0.96);
  }
</style>
