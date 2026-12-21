<!--
  „Spieler verwalten" als Vollbild-Fenster (wie die Anleitung): Liste der bekannten Spieler,
  neuen anlegen; einen antippen → Name, Farbe, Symbol ändern oder löschen. Schließt mit
  „Fertig", Escape oder auf Android mit der Zurück-Geste. Erreichbar aus „Wer spielt mit?" und
  den Einstellungen.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import Avatar from './Avatar.svelte'
  import { FARBNAMEN, SPIELERFARBEN, type Spielerfarbe, SYMBOLE } from './spielerkartei'
  import { kartei } from './spielerkartei.svelte'
  import { MAX_NAME } from './spieler'

  let dialog: HTMLDialogElement
  /** Wer gerade bearbeitet wird (`null` = Liste) */
  let id = $state<string | null>(null)
  let name = $state('')
  let fehler = $state('')
  let neuName = $state('')
  let neuFehler = $state('')

  const spieler = $derived(id === null ? undefined : kartei.spieler.find((s) => s.id === id))
  const alphabetisch = $derived([...kartei.spieler].sort((a, b) => a.name.localeCompare(b.name, 'de')))
  const FARBEN = Object.keys(SPIELERFARBEN) as Spielerfarbe[]

  onMount(() => dialog.showModal())

  function oeffne(spielerId: string) {
    id = spielerId
    name = kartei.spieler.find((s) => s.id === spielerId)?.name ?? ''
    fehler = ''
  }

  /** Geänderten Namen übernehmen; false bei Fehler (Meldung bleibt stehen). */
  function nameUebernehmen(): boolean {
    if (!spieler || name === spieler.name) return true
    try {
      kartei.aendere(spieler.id, { name })
      fehler = ''
      return true
    } catch (e) {
      fehler = (e as Error).message
      return false
    }
  }

  function zurListe() {
    if (nameUebernehmen()) id = null
  }

  function fertig() {
    if (nameUebernehmen()) dialog.close()
  }

  function loeschen() {
    if (spieler && confirm(`${spieler.name} aus der Liste löschen? Laufende Partien bleiben, wie sie sind.`)) {
      kartei.entferne(spieler.id)
      id = null
    }
  }

  function hinzufuegen(e: SubmitEvent) {
    e.preventDefault()
    try {
      kartei.fuegeHinzu(neuName)
      neuName = ''
      neuFehler = ''
    } catch (fehlerNeu) {
      neuFehler = (fehlerNeu as Error).message
    }
  }
</script>

<dialog
  bind:this={dialog}
  class="spieler-dialog"
  onclose={() => (kartei.offen = false)}
  aria-labelledby="spieler-titel"
>
  <header>
    {#if spieler}
      <button class="glasknopf zur-liste" aria-label="Zurück zur Liste" onclick={zurListe}>
        <svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" /></svg>
      </button>
    {/if}
    <h2 id="spieler-titel">{spieler ? 'Spieler bearbeiten' : 'Spieler'}</h2>
    <button class="fertig" onclick={fertig}>Fertig</button>
  </header>

  <div class="flaeche">
    {#if spieler}
      <div class="vorschau">
        <Avatar name={name || spieler.name} farbe={spieler.farbe} symbol={spieler.symbol} />
      </div>

      <label class="feldtitel" for="spieler-name">Name</label>
      <input
        id="spieler-name"
        bind:value={name}
        maxlength={MAX_NAME}
        autocomplete="off"
        autocapitalize="words"
        spellcheck="false"
        aria-invalid={fehler !== ''}
        aria-describedby={fehler ? 'spieler-fehler' : undefined}
        onkeydown={(e) => e.key === 'Enter' && nameUebernehmen()}
      />
      {#if fehler}<p class="fehler" id="spieler-fehler" role="alert">{fehler}</p>{/if}

      <h3 class="feldtitel" id="farbe-titel">Farbe</h3>
      <div class="farben" role="group" aria-labelledby="farbe-titel">
        {#each FARBEN as f (f)}
          <button
            class="farbe"
            style:background={SPIELERFARBEN[f]}
            aria-label={FARBNAMEN[f]}
            aria-pressed={spieler.farbe === f}
            onclick={() => kartei.aendere(spieler.id, { farbe: f })}
          ></button>
        {/each}
      </div>

      <h3 class="feldtitel" id="symbol-titel">Symbol</h3>
      <div class="symbole" role="group" aria-labelledby="symbol-titel">
        <button
          class="symbol buchstabe"
          aria-label="Anfangsbuchstabe"
          aria-pressed={spieler.symbol === null}
          onclick={() => kartei.aendere(spieler.id, { symbol: null })}>Aa</button
        >
        {#each SYMBOLE as s (s)}
          <button class="symbol" aria-pressed={spieler.symbol === s} onclick={() => kartei.aendere(spieler.id, { symbol: s })}
            >{s}</button
          >
        {/each}
      </div>

      <button class="loeschen" onclick={loeschen}>Aus der Liste löschen</button>
      <p class="erklaerung">
        Ändern und Löschen wirken auf die Liste und künftige Partien. Laufende Partien behalten ihre
        Namen.
      </p>
    {:else}
      <p class="erklaerung">
        Wer schon mitgespielt hat, steht hier und lässt sich in „Wer spielt mit?" mit einem Tipp
        auswählen. Neue Namen kommen beim Start einer Partie von selbst dazu.
      </p>

      {#if alphabetisch.length > 0}
        <ul class="liste">
          {#each alphabetisch as s (s.id)}
            <li>
              <button class="eintrag" onclick={() => oeffne(s.id)}>
                <Avatar name={s.name} farbe={s.farbe} symbol={s.symbol} />
                <span class="name">{s.name}</span>
                <svg class="pfeil" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="leer">Noch niemand in der Liste.</p>
      {/if}

      <form class="neu" onsubmit={hinzufuegen}>
        <label class="sr-only" for="neuer-spieler">Neuer Spieler</label>
        <input
          id="neuer-spieler"
          bind:value={neuName}
          placeholder="Neuer Spieler"
          maxlength={MAX_NAME}
          autocomplete="off"
          autocapitalize="words"
          spellcheck="false"
        />
        <button type="submit">Hinzufügen</button>
      </form>
      {#if neuFehler}<p class="fehler" role="alert">{neuFehler}</p>{/if}
    {/if}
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
    gap: 0.75rem;
    padding: calc(0.6rem + env(safe-area-inset-top)) calc(0.75rem + env(safe-area-inset-right)) 0.6rem
      calc(0.75rem + env(safe-area-inset-left));
  }
  h2 {
    flex: 1;
    margin: 0 0 0 0.25rem;
    font-size: 1.1rem;
  }
  .zur-liste svg {
    width: 0.75rem;
    height: 1.25rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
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
  .flaeche {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem calc(1rem + env(safe-area-inset-right)) calc(2rem + env(safe-area-inset-bottom))
      calc(1rem + env(safe-area-inset-left));
  }
  .erklaerung,
  .leer {
    margin: 0 0.25rem;
    font-size: 0.9rem;
    color: var(--tinte-leise);
  }

  /* Liste als gruppierte Karte */
  .liste {
    margin: 0;
    padding: 0;
    border-radius: 1.375rem;
    background: var(--karte);
    list-style: none;
    overflow: hidden;
  }
  .liste li + li {
    border-top: 1px solid var(--linie);
  }
  .eintrag {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    min-height: 3.25rem;
    padding: 0 1rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
  }
  .eintrag:active {
    background: var(--glas);
  }
  .eintrag .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pfeil {
    flex: none;
    width: 0.55rem;
    height: 0.9rem;
    fill: none;
    stroke: var(--tinte-leise);
    stroke-width: 2;
    stroke-linecap: round;
  }

  .neu {
    display: flex;
    gap: 0.5rem;
  }
  input {
    flex: 1;
    min-width: 0;
    height: 3rem;
    padding: 0 0.9rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1rem;
    background: var(--karte);
    color: inherit;
    /* mindestens 16 px (auch bei kleiner Schrift), sonst zoomt iOS beim Antippen */
    font: inherit;
    font-size: max(1.05rem, 16px);
  }
  input:focus {
    outline: 2px solid var(--tisch);
    outline-offset: 1px;
  }
  .neu button {
    padding: 0 1.1rem;
    border: 0;
    border-radius: 999px;
    background: var(--tisch);
    color: var(--auf-tisch);
    font: inherit;
    font-weight: 700;
  }
  .fehler {
    margin: -0.25rem 0.25rem 0;
    color: var(--hinweis-schrift);
    font-weight: 600;
  }

  /* Bearbeiten */
  .vorschau {
    display: grid;
    place-items: center;
    padding: 0.5rem 0;
  }
  .vorschau :global(.avatar) {
    width: 4.5rem;
    height: 4.5rem;
    font-size: 2rem;
  }
  .feldtitel {
    margin: 0.5rem 0 -0.25rem 0.25rem;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .farben,
  .symbole {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
    gap: 0.5rem;
    padding: 0.75rem;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  .farbe,
  .symbol {
    aspect-ratio: 1;
    min-height: 2.75rem;
    border: 0;
    border-radius: 50%;
    font: inherit;
  }
  .farbe[aria-pressed='true'] {
    box-shadow:
      0 0 0 3px var(--karte),
      0 0 0 5px var(--tinte);
  }
  .symbol {
    background: var(--glas);
    font-size: 1.35rem;
    line-height: 1;
  }
  .symbol.buchstabe {
    color: inherit;
    font-size: 0.95rem;
    font-weight: 700;
  }
  .symbol[aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--tisch);
    background: color-mix(in srgb, var(--tisch) 14%, var(--karte));
  }
  .loeschen {
    margin-top: 0.5rem;
    min-height: 3rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: none;
    color: var(--hinweis-schrift);
    font: inherit;
    font-weight: 700;
  }
</style>
