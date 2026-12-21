<!--
  Wer spielt mit? Namen eingeben, dann startet das Spiel. Gemeinsam für alle Spiele mit
  mehreren Namen (Würfelblock, Zähler); die Akzentfarbe (--akzent) setzt das Spiel.
-->
<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import { bereinigeName, MAX_NAME, MAX_SPIELER, standardName } from './spieler'

  let {
    letzteNamen,
    onstarten,
    children,
  }: {
    /** Namen der letzten Partie als Vorschlag */
    letzteNamen: readonly string[]
    onstarten: (namen: string[]) => void
    /** Hinweis unter dem Start-Knopf */
    children?: Snippet
  } = $props()

  // Vorschlag: die Namen der letzten Partie, sonst zwei leere Felder.
  // svelte-ignore state_referenced_locally
  let namen = $state<string[]>(letzteNamen.length > 0 ? [...letzteNamen] : ['', ''])
  let felder = $state<HTMLInputElement[]>([])

  async function hinzufuegen() {
    if (namen.length >= MAX_SPIELER) return
    namen.push('')
    await tick()
    felder[namen.length - 1]?.focus()
  }

  function entfernen(i: number) {
    if (namen.length > 1) namen.splice(i, 1)
  }

  // „Weiter" auf der Handytastatur springt ins nächste Feld, statt die Partie zu starten.
  function beiTaste(e: KeyboardEvent, i: number) {
    if (e.key === 'Enter' && i < namen.length - 1) {
      e.preventDefault()
      felder[i + 1]?.focus()
    }
  }

  function starten(e: SubmitEvent) {
    e.preventDefault()
    onstarten(namen)
  }
</script>

<form class="aufstellung" onsubmit={starten}>
  <h2>Wer spielt mit?</h2>

  <!-- eine Karte: je Spieler eine Zeile, „Spieler hinzufügen" als letzte -->
  <div class="liste">
    <ol>
      {#each namen as _, i}
        <li>
          <label for="name-{i}" class="nr">{i + 1}</label>
          <input
            id="name-{i}"
            bind:this={felder[i]}
            bind:value={namen[i]}
            placeholder={standardName(i)}
            maxlength={MAX_NAME}
            autocomplete="off"
            autocapitalize="words"
            spellcheck="false"
            enterkeyhint={i < namen.length - 1 ? 'next' : 'go'}
            onkeydown={(e) => beiTaste(e, i)}
          />
          {#if namen.length > 1}
            <button
              type="button"
              class="entfernen"
              aria-label="{bereinigeName(namen[i], i)} entfernen"
              onclick={() => entfernen(i)}>×</button
            >
          {/if}
        </li>
      {/each}
    </ol>

    {#if namen.length < MAX_SPIELER}
      <button type="button" class="hinzufuegen" onclick={hinzufuegen}
        ><span class="plus" aria-hidden="true">+</span> Spieler hinzufügen</button
      >
    {/if}
  </div>

  <button type="submit" class="los">Partie starten</button>

  {#if children}
    <p class="hinweis">{@render children()}</p>
  {/if}
</form>

<style>
  .aufstellung {
    display: grid;
    gap: 0.9rem;
    padding: 1.25rem 0 calc(1.5rem + env(safe-area-inset-bottom));
  }
  h2 {
    margin: 0 0 0.1rem 0.25rem;
    font-size: 1.5rem;
    font-weight: 700;
  }
  /* Gruppierte Karte wie im Startmenü */
  .liste {
    border-radius: 1.375rem;
    background: var(--karte);
    overflow: hidden;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0 0.25rem 0 0.9rem;
    border-bottom: 1px solid var(--linie);
  }
  .nr {
    flex: 0 0 1.75rem;
    height: 1.75rem;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--akzent);
    color: #fff;
    font-size: 0.9rem;
    font-weight: 700;
  }
  input {
    flex: 1;
    min-width: 0;
    height: 3.25rem;
    padding: 0 0.5rem;
    border: 0;
    border-radius: 0.6rem;
    background: none;
    color: inherit;
    /* mindestens 16 px, sonst zoomt iOS beim Antippen */
    font: inherit;
    font-size: 1.05rem;
  }
  input:focus {
    outline: 2px solid var(--akzent-schrift);
    outline-offset: -2px;
  }
  .entfernen {
    flex: 0 0 2.75rem;
    height: 2.75rem;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--tinte-leise);
    font-size: 1.5rem;
    line-height: 1;
  }
  .entfernen:active {
    background: var(--glas);
  }
  .hinzufuegen {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 3.25rem;
    padding: 0 0.9rem;
    border: 0;
    background: none;
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
    text-align: left;
  }
  .hinzufuegen:active {
    background: var(--glas);
  }
  .plus {
    flex: 0 0 1.75rem;
    height: 1.75rem;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--glas);
    font-size: 1.2rem;
    font-weight: 700;
    line-height: 1;
  }
  /* Ohne „Spieler hinzufügen" (8 Spieler) keine Linie unter der letzten Zeile */
  .liste > ol:last-child li:last-child {
    border-bottom: 0;
  }
  .los {
    height: 3.25rem;
    margin-top: 0.25rem;
    border: 0;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font: inherit;
    font-size: 1.1rem;
    font-weight: 700;
  }
  .los:active {
    transform: scale(0.98);
  }
  .hinweis {
    margin: 0 0.25rem;
    font-size: 0.9rem;
    color: var(--tinte-leise);
  }
</style>
