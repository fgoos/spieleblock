<!--
  Anleitung eines Spiels als Vollbild-Fenster. Schließt mit „Fertig", Escape oder auf Android
  mit der Zurück-Geste. Springt beim Öffnen zum Anker (z. B. der Regel eines Kästchens).
  Gestaltet auch die Inhalte der Anleitungs-Komponenten (Überschriften, Listen, Tabellen).
-->
<script lang="ts">
  import { onMount, type Component } from 'svelte'
  import { anleitung } from './anleitung.svelte'

  let { titel, inhalt: Inhalt }: { titel: string; inhalt: Component } = $props()

  let dialog: HTMLDialogElement
  let flaeche: HTMLElement

  onMount(() => {
    dialog.showModal()
    const ziel = anleitung.anker ? flaeche.querySelector<HTMLElement>(`#${CSS.escape(anleitung.anker)}`) : null
    if (ziel) {
      ziel.scrollIntoView({ block: 'center' })
      ziel.classList.add('angesprungen')
    } else {
      flaeche.scrollTop = 0
    }
  })
</script>

<dialog bind:this={dialog} class="anleitung" onclose={() => anleitung.schliesse()} aria-labelledby="anleitung-titel">
  <header>
    <h2 id="anleitung-titel">Anleitung: {titel}</h2>
    <button class="fertig" onclick={() => dialog.close()}>Fertig</button>
  </header>
  <div class="flaeche" bind:this={flaeche}>
    <Inhalt />
    <p class="fussnote">Regeln in eigenen Worten zusammengefasst. Im Zweifel gilt die Anleitung aus der Spielschachtel.</p>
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
    /* Nur der Textbereich scrollt, die Kopfzeile mit „Fertig" bleibt immer sichtbar. */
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
    justify-content: space-between;
    gap: 1rem;
    padding: calc(0.6rem + env(safe-area-inset-top)) calc(0.75rem + env(safe-area-inset-right)) 0.6rem
      calc(1rem + env(safe-area-inset-left));
  }
  h2 {
    margin: 0;
    font-size: 1.1rem;
  }
  /* Glaspille wie die runden Knöpfe in der Kopfzeile */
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
  .fertig:active {
    background: var(--glas-rand);
  }
  .flaeche {
    /* Bezugsrahmen auch für absolut positionierte Elemente (z. B. .sr-only), sonst wird
       das Fenster selbst scrollbar und die Kopfzeile rutscht beim Anspringen weg. */
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0.5rem calc(1rem + env(safe-area-inset-right)) calc(2rem + env(safe-area-inset-bottom))
      calc(1rem + env(safe-area-inset-left));
    line-height: 1.5;
  }
  .flaeche :global(h3) {
    margin: 1.4rem 0 0.4rem;
    font-size: 1.05rem;
    color: var(--tisch);
  }
  .flaeche :global(p) {
    margin: 0.4rem 0;
  }
  .flaeche :global(ul),
  .flaeche :global(ol) {
    margin: 0.4rem 0;
    padding-left: 1.3rem;
  }
  .flaeche :global(li) {
    margin: 0.2rem 0;
  }
  /* Tabellen als Karten */
  .flaeche :global(table) {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    margin: 0.6rem 0;
    border-radius: 1.1rem;
    background: var(--karte);
    overflow: hidden;
    font-size: 0.95rem;
  }
  .flaeche :global(th),
  .flaeche :global(td) {
    padding: 0.55rem 0.5rem;
    border-bottom: 1px solid var(--linie);
    text-align: left;
    vertical-align: top;
  }
  .flaeche :global(tr > :first-child) {
    padding-left: 0.9rem;
  }
  .flaeche :global(tr > :last-child) {
    padding-right: 0.9rem;
  }
  .flaeche :global(tbody tr:last-child > *) {
    border-bottom: 0;
  }
  .flaeche :global(td.zahl),
  .flaeche :global(th.zahl) {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .flaeche :global(.angesprungen) {
    background: var(--hinweis-grund);
    transition: background 2s ease-out;
  }
  .fussnote {
    margin-top: 1.5rem !important;
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }
</style>
