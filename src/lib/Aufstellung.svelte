<!--
  Wer spielt mit? Namen eingeben, dann startet das Spiel. Gemeinsam für alle Spiele mit
  mehreren Namen (Würfelblock, Zähler); die Akzentfarbe (--akzent) setzt das Spiel.
-->
<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import Avatar from './Avatar.svelte'
  import { bereinigeName, MAX_NAME, MAX_SPIELER, standardName } from './spieler'
  import { gleicherName } from './spielerkartei'
  import { kartei } from './spielerkartei.svelte'

  /** So viele bekannte Spieler stehen als Knöpfe da (zuletzt gespielte zuerst); alle unter „Verwalten". */
  const KNOEPFE = 12

  let {
    letzteNamen,
    onstarten,
    children,
    min = 1,
    max = MAX_SPIELER,
  }: {
    /** Namen der letzten Partie als Vorschlag */
    letzteNamen: readonly string[]
    onstarten: (namen: string[]) => void
    /** Spielerzahl, die das Spiel braucht (z. B. Wizard 3–6) */
    min?: number
    max?: number
    /** Hinweis unter dem Start-Knopf */
    children?: Snippet
  } = $props()

  // Vorschlag: die Namen der letzten Partie, sonst zwei leere Felder.
  // svelte-ignore state_referenced_locally
  let namen = $state<string[]>(vorschlag())

  function vorschlag() {
    const liste = letzteNamen.slice(0, max)
    while (liste.length < Math.min(Math.max(2, min), max)) liste.push('')
    return liste
  }
  let felder = $state<HTMLInputElement[]>([])

  async function hinzufuegen() {
    if (namen.length >= max) return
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

  const bekannte = $derived(kartei.sortiert.slice(0, KNOEPFE))
  const istDabei = (name: string) => namen.some((n) => gleicherName(n, name))

  /** Bekannten Spieler mit einem Tipp dazunehmen (ins erste leere Feld) oder wieder herausnehmen. */
  function umschalten(name: string) {
    const i = namen.findIndex((n) => gleicherName(n, name))
    if (i >= 0) {
      if (namen.length > 1) namen.splice(i, 1)
      else namen[0] = ''
      return
    }
    const leer = namen.findIndex((n) => n.trim() === '')
    if (leer >= 0) namen[leer] = name
    else if (namen.length < max) namen.push(name)
  }

  function starten(e: SubmitEvent) {
    e.preventDefault()
    if (namen.length < min) return
    // Neue Namen kommen in die Spielerkartei, bekannte gelten als zuletzt gespielt.
    kartei.ergaenze(namen.map(bereinigeName))
    onstarten(namen)
  }
</script>

<form class="aufstellung" onsubmit={starten}>
  <h2>Wer spielt mit?</h2>

  {#if bekannte.length > 0}
    <section class="bekannt" aria-labelledby="bekannt-titel">
      <div class="bekannt-kopf">
        <h3 id="bekannt-titel">Bekannte Spieler</h3>
        <button type="button" class="verwalten" onclick={() => (kartei.offen = true)}>Verwalten</button>
      </div>
      <div class="chips">
        {#each bekannte as s (s.id)}
          <button type="button" class="chip" aria-pressed={istDabei(s.name)} onclick={() => umschalten(s.name)}>
            <Avatar name={s.name} farbe={s.farbe} symbol={s.symbol} />
            <span>{s.name}</span>
          </button>
        {/each}
      </div>
    </section>
  {/if}

  <!-- eine Karte: je Spieler eine Zeile, „Spieler hinzufügen" als letzte -->
  <div class="liste">
    <ol>
      {#each namen as _, i}
        {@const bekannt = kartei.finde(namen[i])}
        <li>
          <!-- bekannter Spieler: sein Kreis; sonst die Nummer -->
          <label for="name-{i}" class="nr" class:mit-avatar={bekannt !== undefined}>
            {#if bekannt}
              <Avatar name={bekannt.name} farbe={bekannt.farbe} symbol={bekannt.symbol} />
            {:else}
              {i + 1}
            {/if}
          </label>
          <input
            id="name-{i}"
            aria-label="Name {i + 1}"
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

    {#if namen.length < max}
      <button type="button" class="hinzufuegen" onclick={hinzufuegen}
        ><span class="plus" aria-hidden="true">+</span> Spieler hinzufügen</button
      >
    {/if}
  </div>

  {#if namen.length < min}
    <p class="mindestens" role="status">Dafür braucht es mindestens {min} Spieler.</p>
  {/if}
  <button type="submit" class="los" disabled={namen.length < min}>Partie starten</button>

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
  .nr.mit-avatar {
    background: none;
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
    /* mindestens 16 px (auch bei kleiner Schrift), sonst zoomt iOS beim Antippen */
    font: inherit;
    font-size: max(1.05rem, 16px);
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
  /* Bekannte Spieler als Knöpfe */
  .bekannt {
    display: grid;
    gap: 0.5rem;
  }
  .bekannt-kopf {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin: 0 0.25rem;
  }
  h3 {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tinte-leise);
  }
  .verwalten {
    min-height: 2.75rem;
    padding: 0 0.25rem;
    border: 0;
    background: none;
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 2.75rem;
    max-width: 100%;
    padding: 0.25rem 0.9rem 0.25rem 0.4rem;
    border: 1.5px solid transparent;
    border-radius: 999px;
    background: var(--karte);
    color: inherit;
    font: inherit;
    font-weight: 600;
  }
  .chip span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip[aria-pressed='true'] {
    border-color: var(--akzent-schrift);
    background: color-mix(in srgb, var(--akzent) 12%, var(--karte));
  }
  .chip:active {
    transform: scale(0.97);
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
  .los:disabled {
    opacity: 0.45;
  }
  .mindestens {
    margin: 0 0.25rem;
    font-weight: 600;
    color: var(--hinweis-schrift);
  }
  .hinweis {
    margin: 0 0.25rem;
    font-size: 0.9rem;
    color: var(--tinte-leise);
  }
</style>
