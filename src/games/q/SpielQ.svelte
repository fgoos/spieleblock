<!--
  Qwixx: ein Block pro Handy. Eigenes Design für das Hochformat: vier Farbspalten, Zahlen von
  oben nach unten (auf dem Papierblock von links nach rechts). Antippen kreuzt an; was nicht
  erlaubt ist, ist gesperrt oder erklärt sich mit einem Hinweis. Gerechnet wird in regeln.ts.
-->
<script lang="ts">
  import {
    type Aktion,
    beschreibe,
    FARB_NAME,
    FARBEN,
    type Farbe,
    FEHLWURF_PUNKTE,
    istAusgelassen,
    KREUZE_ZUM_SCHLIESSEN,
    MAX_FEHLWUERFE,
    spielende,
    warumNicht,
    wertung,
    ZAHLEN,
  } from './regeln'
  import { spielQ } from './zustand.svelte'

  // Die Farbtöne der Reihen stehen unten im <style> (Klasse = Farbe), mit eigenen Werten für Dunkel.

  const block = $derived(spielQ.block)
  const w = $derived(wertung(block))
  const ende = $derived(spielende(block))
  const letzte = $derived(spielQ.aktionen.at(-1))

  let hinweis = $state('')
  let hinweisTimer: ReturnType<typeof setTimeout> | undefined

  function zeigeHinweis(text: string) {
    hinweis = text
    clearTimeout(hinweisTimer)
    hinweisTimer = setTimeout(() => (hinweis = ''), 2600)
  }

  /** Jede erlaubte Aktion räumt einen alten Hinweis weg. */
  function fuehreAus(aktion: Aktion) {
    hinweis = ''
    spielQ.tue(aktion)
  }

  function tippe(farbe: Farbe, zahl: number) {
    const grund = warumNicht(block, farbe, zahl)
    if (grund) return zeigeHinweis(grund)
    fuehreAus({ art: 'kreuz', farbe, zahl })
  }

  function schlossTippen(farbe: Farbe) {
    const reihe = block.reihen[farbe]
    if (reihe.geschlossen) return
    const ganzRechts = ZAHLEN[farbe].at(-1)
    if (confirm(`Hat jemand anderes die Reihe ${FARB_NAME[farbe]} abgeschlossen?\n\n(Wenn du selbst abschließt: einfach die ${ganzRechts} antippen.)`)) {
      fuehreAus({ art: 'geschlossen', farbe })
    }
  }

  function fehlwurf() {
    if (block.fehlwuerfe < MAX_FEHLWUERFE) fuehreAus({ art: 'fehlwurf' })
  }

  function neuePartie() {
    if (spielQ.aktionen.length === 0 || ende || confirm('Neue Partie beginnen? Dieser Block wird geleert.')) {
      spielQ.neuePartie()
    }
  }

  function zustandText(farbe: Farbe, zahl: number) {
    if (block.reihen[farbe].kreuze.includes(zahl)) return ', angekreuzt'
    if (istAusgelassen(block, farbe, zahl)) return ', ausgelassen'
    return ''
  }
</script>

{#if spielQ.speichertNicht}
  <p class="warnung" role="status">
    Dieser Browser speichert die Partie gerade nicht. Schließt du die App, geht sie verloren.
  </p>
{/if}

{#if spielQ.geladen}
  {#if ende}
    <section class="ende" aria-live="polite">
      <h2>Spielende</h2>
      <p>
        {ende === 'zwei Reihen' ? 'Zwei Reihen sind geschlossen.' : 'Vier Fehlwürfe.'}
        Dein Ergebnis: <strong>{w.gesamt} Punkte</strong>
      </p>
      <p class="klein">Fällt im selben Wurf noch ein Kreuz an, kannst du es noch eintragen.</p>
      <button class="haupt" onclick={neuePartie}>Neue Partie</button>
    </section>
  {/if}

  <div class="spalten">
    {#each FARBEN as farbe (farbe)}
      {@const reihe = block.reihen[farbe]}
      <div class="spalte {farbe}" class:zu={reihe.geschlossen !== null}>
        <div class="kopf">{FARB_NAME[farbe]}</div>
        {#each ZAHLEN[farbe] as zahl, i (zahl)}
          {@const kreuz = reihe.kreuze.includes(zahl)}
          {@const aus = istAusgelassen(block, farbe, zahl)}
          {@const ganzRechts = i === ZAHLEN[farbe].length - 1}
          <button
            class="zahl"
            class:kreuz
            class:aus
            class:wartet={ganzRechts && !kreuz && reihe.kreuze.length < KREUZE_ZUM_SCHLIESSEN}
            aria-label="{FARB_NAME[farbe]} {zahl}{zustandText(farbe, zahl)}"
            disabled={kreuz || aus || reihe.geschlossen !== null}
            onclick={() => tippe(farbe, zahl)}
          >
            {zahl}
            {#if ganzRechts && !kreuz && reihe.geschlossen === null}<small>ab {KREUZE_ZUM_SCHLIESSEN}</small>{/if}
          </button>
        {/each}
        <button
          class="schloss"
          class:selbst={reihe.geschlossen === 'selbst'}
          class:andere={reihe.geschlossen === 'andere'}
          aria-label={reihe.geschlossen === 'selbst'
            ? `${FARB_NAME[farbe]}: selbst abgeschlossen, Schloss zählt als Kreuz`
            : reihe.geschlossen === 'andere'
              ? `${FARB_NAME[farbe]}: von anderen abgeschlossen`
              : `${FARB_NAME[farbe]}: Reihe wurde von anderen abgeschlossen`}
          disabled={reihe.geschlossen !== null}
          onclick={() => schlossTippen(farbe)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            {#if reihe.geschlossen}
              <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" stroke-width="2.2" />
              <rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor" />
            {:else}
              <path d="M7.5 10V7.5a4.5 4.5 0 0 1 8.7-1.6" fill="none" stroke="currentColor" stroke-width="2.2" />
              <rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2" />
            {/if}
          </svg>
        </button>
        <div class="reihenpunkte" aria-label="{FARB_NAME[farbe]}: {w.reihen[farbe].kreuze} Kreuze, {w.reihen[farbe].punkte} Punkte">
          <span class="anzahl">{w.reihen[farbe].kreuze} ✕</span>
          <strong>{w.reihen[farbe].punkte}</strong>
        </div>
      </div>
    {/each}
  </div>

  <div class="fehlwuerfe">
    <button class="fehlwurf-knopf" disabled={block.fehlwuerfe >= MAX_FEHLWUERFE} onclick={fehlwurf}>
      Fehlwurf <small>−{FEHLWURF_PUNKTE}</small>
    </button>
    <span class="kaestchen" aria-label="{block.fehlwuerfe} von {MAX_FEHLWUERFE} Fehlwürfen">
      {#each Array(MAX_FEHLWUERFE) as _, i (i)}
        <span class="kasten" class:voll={i < block.fehlwuerfe}></span>
      {/each}
    </span>
    <span class="abzug">{w.abzug > 0 ? `−${w.abzug}` : '0'}</span>
  </div>

  <div class="gesamt">
    <span class="rechnung">
      {FARBEN.map((f) => w.reihen[f].punkte).join(' + ')}{w.abzug > 0 ? ` − ${w.abzug}` : ''} =
    </span>
    <strong>{w.gesamt}</strong>
  </div>

  {#if hinweis}
    <p class="hinweis" role="status">{hinweis}</p>
  {/if}

  <!-- Schwebende Leiste wie im Kniffel-Block: der Gesamtstand bleibt immer im Bild -->
  <div class="aktionen">
    <p class="stand"><small>Gesamt</small> <strong>{w.gesamt}</strong></p>
    <div class="knoepfe">
      <button class="rueckgaengig" disabled={!letzte} onclick={() => spielQ.rueckgaengig()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
        <span class="rueck-text">
          Rückgängig
          {#if letzte}<small>{beschreibe(letzte)}</small>{/if}
        </span>
      </button>
      <button class="glasknopf neu" aria-label="Neue Partie" onclick={neuePartie}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 12a8 8 0 1 1-2.34-5.66" />
          <path d="M20 4v4.5h-4.5" />
        </svg>
      </button>
    </div>
  </div>
{/if}

<style>
  /* Eigene Farbtöne je Reihe: Band, Schrift auf dem Band, Zahlen (gut lesbar), Hintergrund. */
  .rot {
    --band: #d84a4a;
    --kopfschrift: #fff;
    --schrift: #b3302f;
    --hell: #fbe9e7;
  }
  .gelb {
    --band: #e3b62f;
    --kopfschrift: #3a2e00;
    --schrift: #8a6a00;
    --hell: #fdf5d9;
  }
  .gruen {
    --band: #3f9a5a;
    --kopfschrift: #fff;
    --schrift: #2c7643;
    --hell: #e4f3e8;
  }
  .blau {
    --band: #3a72c4;
    --kopfschrift: #fff;
    --schrift: #2b5aa0;
    --hell: #e5edf9;
  }
  /* Dunkel: Band bleibt, Zahlen aufgehellt (≥ 5,5 : 1), Hintergrund nur leicht getönt. */
  :global([data-schema='dunkel']) .spalte {
    --schrift: color-mix(in srgb, var(--band), white 30%);
    --hell: color-mix(in srgb, var(--band) 18%, var(--papier));
  }

  .ende {
    display: grid;
    gap: 0.45rem;
    margin: 0.75rem 0 0;
    padding: 1.1rem 1.1rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  .ende h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .ende p {
    margin: 0;
  }
  .ende .klein {
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }

  .spalten {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem;
    margin-top: 0.75rem;
  }
  .spalte {
    display: grid;
    gap: 0.2rem;
    padding: 0 0 0.35rem;
    border-radius: 1.1rem;
    background: var(--hell);
    overflow: hidden;
  }
  .kopf {
    padding: 0.35rem 0;
    background: var(--band);
    color: var(--kopfschrift);
    font-weight: 800;
    text-align: center;
    font-size: 0.9rem;
  }

  button {
    font: inherit;
    color: inherit;
  }
  .zahl,
  .schloss {
    position: relative;
    display: grid;
    place-content: center;
    height: 2.6rem;
    margin: 0 0.3rem;
    border: 1.5px solid color-mix(in srgb, var(--band) 45%, transparent);
    border-radius: 0.55rem;
    background: var(--karte);
    color: var(--schrift);
    font-size: 1.2rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  .zahl small {
    font-size: 0.6rem;
    font-weight: 600;
    opacity: 0.8;
  }
  .zahl:not(:disabled):active {
    background: var(--hell);
  }
  /* angekreuzt: ein gezeichnetes X über der Zahl (keine Sonderzeichen nötig) */
  .zahl.kreuz {
    color: color-mix(in srgb, var(--schrift) 45%, transparent);
  }
  .zahl.kreuz::before,
  .zahl.kreuz::after,
  .schloss.selbst::before,
  .schloss.selbst::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1.9rem;
    height: 0.2rem;
    border-radius: 0.1rem;
    background: var(--tinte);
  }
  .zahl.kreuz::before,
  .schloss.selbst::before {
    transform: translate(-50%, -50%) rotate(45deg);
  }
  .zahl.kreuz::after,
  .schloss.selbst::after {
    transform: translate(-50%, -50%) rotate(-45deg);
  }
  /* ausgelassen: dünn durchgestrichen, nicht mehr wählbar */
  .zahl.aus {
    opacity: 0.35;
    text-decoration: line-through;
    border-style: dashed;
  }
  /* ganz rechts, aber noch keine 5 Kreuze */
  .zahl.wartet {
    border-style: dashed;
  }
  .zu .zahl:not(.kreuz) {
    opacity: 0.35;
  }
  .schloss {
    color: var(--band);
  }
  .schloss.andere {
    color: var(--tinte-leise);
  }

  .reihenpunkte {
    display: grid;
    justify-items: center;
    margin-top: 0.15rem;
    line-height: 1.15;
  }
  .reihenpunkte .anzahl {
    font-size: 0.75rem;
    color: var(--tinte-leise);
  }
  .reihenpunkte strong {
    font-size: 1.15rem;
    font-variant-numeric: tabular-nums;
  }

  /* Fehlwürfe und Gesamt als eine Karte */
  .fehlwuerfe {
    display: flex;
    /* bei großer Schrift rutschen Kästchen und Abzug in eine zweite Zeile */
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    margin-top: 0.75rem;
    padding: 0.6rem 1rem 0.6rem 0.6rem;
    border-radius: 1.375rem 1.375rem 0 0;
    background: var(--karte);
    border-bottom: 1px solid var(--linie);
  }
  .fehlwurf-knopf {
    min-height: 2.75rem;
    padding: 0 1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    font-weight: 700;
  }
  .fehlwurf-knopf small {
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .fehlwurf-knopf:disabled {
    opacity: 0.45;
  }
  .kaestchen {
    display: flex;
    gap: 0.35rem;
  }
  .kasten {
    position: relative;
    width: 1.4rem;
    height: 1.4rem;
    border: 2px solid var(--tinte-leise);
    border-radius: 0.3rem;
  }
  .kasten.voll::before,
  .kasten.voll::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1.3rem;
    height: 0.16rem;
    background: var(--tinte);
  }
  .kasten.voll::before {
    transform: translate(-50%, -50%) rotate(45deg);
  }
  .kasten.voll::after {
    transform: translate(-50%, -50%) rotate(-45deg);
  }
  .abzug {
    margin-left: auto;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .gesamt {
    display: flex;
    align-items: baseline;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 0.6rem 1rem 0.7rem;
    border-radius: 0 0 1.375rem 1.375rem;
    background: var(--karte);
  }
  .gesamt .rechnung {
    color: var(--tinte-leise);
    font-variant-numeric: tabular-nums;
  }
  .gesamt strong {
    font-size: 1.6rem;
    font-variant-numeric: tabular-nums;
  }

  .hinweis {
    position: fixed;
    left: 50%;
    bottom: calc(6rem + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 6;
    max-width: calc(100% - 2rem);
    margin: 0;
    padding: 0.6rem 0.9rem;
    border-radius: 1.2rem;
    background: var(--tinte);
    color: var(--papier);
    font-size: 0.95rem;
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.2);
  }

  /* Schwebende Leiste: bleibt unten im Griff */
  .aktionen {
    position: sticky;
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
    z-index: 4;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4rem 0.5rem;
    margin: 1rem 0 calc(0.75rem + env(safe-area-inset-bottom));
    padding: 0.45rem 0.45rem 0.45rem 1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1.9rem;
    background: color-mix(in srgb, var(--karte-hoch) 92%, transparent);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
    box-shadow: 0 0.25rem 1.2rem rgb(0 0 0 / 0.08);
  }
  .stand {
    flex: 1 1 4rem;
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
    margin: 0;
  }
  .stand small {
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }
  .stand strong {
    font-size: 1.5rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  /* Rückgängig und Neue Partie brechen nur gemeinsam in eine zweite Zeile um */
  .knoepfe {
    flex: 0 1 auto;
    display: flex;
    gap: 0.4rem;
    min-width: 0;
    margin-left: auto;
  }
  .ende .haupt {
    min-height: 3rem;
    margin-top: 0.3rem;
    border: 0;
    border-radius: 999px;
    background: var(--tisch);
    color: var(--auf-tisch);
    font-weight: 700;
  }
  .rueckgaengig {
    flex: 0 1 auto;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    max-width: 11rem;
    min-height: 2.75rem;
    padding: 0.25rem 1rem 0.25rem 0.8rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1.4rem;
    background: var(--glas);
    font-weight: 600;
    line-height: 1.15;
  }
  .rueckgaengig svg {
    flex: none;
    width: 1.1rem;
    height: 1.1rem;
    fill: none;
    stroke: var(--tisch);
    stroke-width: 2.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .rueck-text {
    display: grid;
    min-width: 0;
    text-align: left;
  }
  .rueckgaengig small {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--tinte-leise);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rueckgaengig:disabled {
    opacity: 0.45;
  }
  /* „button { color: inherit }" oben würde die Hauptfarbe des Glasknopfs überschreiben */
  .neu {
    color: var(--tisch);
  }
  .neu svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
