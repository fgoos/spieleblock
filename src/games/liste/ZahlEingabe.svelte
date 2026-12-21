<!--
  Punkte für ein Feld der Rundenliste eintippen: eigener Ziffernblock mit ±, weil die
  Zahlentastatur des iPhones kein Minus hat. Als <dialog> von unten wie die Wertauswahl im
  Würfelblock; Escape, Tippen daneben und auf Android die Zurück-Geste schließen ihn.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { MAX_BETRAG } from './regeln'

  let {
    runde,
    spielerName,
    aktuell,
    onwahl,
    onloeschenRunde,
    onschliessen,
  }: {
    /** Rundennummer ab 1 (nur zur Anzeige) */
    runde: number
    spielerName: string
    /** Was schon im Feld steht (`null` = leer). */
    aktuell: number | null
    /** `null` = Feld leeren. */
    onwahl: (wert: number | null) => void
    onloeschenRunde: () => void
    onschliessen: () => void
  } = $props()

  let dialog: HTMLDialogElement
  // Startwert: was schon im Feld steht
  // svelte-ignore state_referenced_locally
  let ziffern = $state(aktuell === null ? '' : String(Math.abs(aktuell)))
  // svelte-ignore state_referenced_locally
  let negativ = $state(aktuell !== null && aktuell < 0)
  const maxStellen = String(MAX_BETRAG).length
  const anzeige = $derived(`${negativ ? '−' : ''}${ziffern === '' ? '0' : ziffern}`)

  onMount(() => dialog.showModal())

  function tippe(ziffer: string) {
    if (ziffern.length >= maxStellen) return
    ziffern = ziffern === '0' ? ziffer : ziffern + ziffer
  }
  const loesche = () => (ziffern = ziffern.slice(0, -1))
  const vorzeichen = () => (negativ = !negativ)

  function eintragen() {
    const betrag = ziffern === '' ? 0 : Number(ziffern)
    onwahl(negativ && betrag !== 0 ? -betrag : betrag)
    dialog.close()
  }

  function leeren() {
    onwahl(null)
    dialog.close()
  }

  function rundeLoeschen() {
    if (confirm(`Runde ${runde} ganz löschen? Die Punkte aller Spieler in dieser Runde gehen verloren.`)) {
      onloeschenRunde()
      dialog.close()
    }
  }

  /** Auch mit einer echten Tastatur bedienbar (Tablet, Rechner). */
  function beiTaste(e: KeyboardEvent) {
    if (/^[0-9]$/.test(e.key)) tippe(e.key)
    else if (e.key === 'Backspace') loesche()
    else if (e.key === '-' || e.key === '+') vorzeichen()
    else if (e.key === 'Enter') eintragen()
    else return
    e.preventDefault()
  }

  function beiKlick(e: MouseEvent) {
    // Tippen auf den abgedunkelten Hintergrund schließt (Escape geht ohnehin).
    if (e.target === dialog) dialog.close()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="zahl-eingabe"
  onclose={onschliessen}
  onclick={beiKlick}
  onkeydown={beiTaste}
  aria-labelledby="eingabe-titel"
>
  <div class="inhalt">
    <header>
      <h2 id="eingabe-titel">Runde {runde}</h2>
      <span class="wer">{spielerName}</span>
    </header>

    <output class="anzeige" aria-live="polite" aria-label="Eingabe">{anzeige}</output>

    <div class="tasten">
      {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as z (z)}
        <button class="taste" onclick={() => tippe(z)}>{z}</button>
      {/each}
      <button class="taste plusminus" aria-label="Vorzeichen wechseln" aria-pressed={negativ} onclick={vorzeichen}>±</button>
      <button class="taste" onclick={() => tippe('0')}>0</button>
      <button class="taste loeschen" aria-label="Letzte Ziffer löschen" onclick={loesche}>⌫</button>
    </div>

    <button class="eintragen" onclick={eintragen}>Eintragen</button>
    <div class="unten">
      {#if aktuell !== null}
        <button class="leise" onclick={leeren}>Feld leeren</button>
      {/if}
      <button class="leise runde-loeschen" onclick={rundeLoeschen}>Runde {runde} löschen</button>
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
    max-width: 60%;
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .anzeige {
    display: block;
    padding: 0.4rem 0.9rem;
    border-radius: 1rem;
    background: var(--glas);
    font-size: 2.2rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .tasten {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }
  button {
    font: inherit;
    color: inherit;
  }
  .taste {
    min-height: 3.25rem;
    border: 1px solid transparent;
    border-radius: 0.9rem;
    background: var(--glas);
    font-size: 1.4rem;
    font-weight: 700;
  }
  .plusminus[aria-pressed='true'] {
    background: var(--akzent);
    color: #fff;
  }
  .taste:active {
    transform: scale(0.96);
  }
  .eintragen {
    min-height: 3.25rem;
    border: 0;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font-size: 1.1rem;
    font-weight: 700;
  }
  .unten {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .leise {
    flex: 1 1 auto;
    min-height: 2.75rem;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--tinte-leise);
    font-weight: 600;
  }
  .runde-loeschen {
    color: var(--hinweis-schrift);
  }
</style>
