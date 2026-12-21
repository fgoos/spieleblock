<!--
  Der Block: eine Spalte pro Spieler. Kästchen antippen → Wert wählen. Bei Spielen mit
  Zusatzwurf-Chips (Kniffel Extreme) zeigt der Spaltenkopf die übrigen Chips, und der
  Spieler am Zug kann einen einsetzen. Gerechnet wird in partie.ts/regelwerk.ts.
-->
<script lang="ts">
  import Endstand from './Endstand.svelte'
  import { istChipSchritt, type Spielstand } from './partie'
  import type { Eintraege } from './regelwerk'
  import { einstellungen } from '../../lib/einstellungen.svelte'
  import WertAuswahl from './WertAuswahl.svelte'
  import type { WurfblockZustand } from './zustand.svelte'

  let { zustand, stand }: { zustand: WurfblockZustand; stand: Spielstand } = $props()

  const rw = $derived(zustand.regelwerk)
  const logik = $derived(zustand.logik)
  const partie = $derived(stand.partie)
  const dran = $derived(logik.amZug(partie))
  const fertig = $derived(logik.istPartieFertig(partie))
  const letzter = $derived(stand.verlauf.at(-1))
  const mitChips = $derived(rw.chips > 0)
  /** Mehr Spieler passen nicht nebeneinander aufs Handy (bei normaler Schrift 6): dann seitlich wischen. */
  const breit = $derived(partie.spieler.length > einstellungen.spaltenOhneWischen)
  /** Wird es eng (normale Schrift: ab 5 Spielern), rückt die Spalte mit den Feldnamen zusammen. */
  const eng = $derived(partie.spieler.length > einstellungen.spaltenOhneWischen - 2)

  let auswahl = $state<{ spieler: number; feld: string } | null>(null)

  function anzeige(wert: number | undefined) {
    return wert === undefined ? '' : wert === 0 ? '–' : String(wert)
  }

  function beschreibung(spieler: number, feld: string, wert: number | undefined) {
    const was = wert === undefined ? 'leer' : wert === 0 ? 'gestrichen' : `${wert} Punkte`
    return `${partie.spieler[spieler]}, ${rw.info[feld].name}: ${was}`
  }

  function partieBeenden() {
    if (confirm('Partie wirklich beenden? Die Punkte dieser Partie gehen verloren.')) zustand.beenden()
  }
</script>

{#if fertig}
  <Endstand {zustand} {partie} />
{:else if dran !== null && (partie.spieler.length > 1 || mitChips)}
  <div class="zug-zeile">
    {#if partie.spieler.length > 1}
      <p class="dran-zeile">Am Zug: <strong>{partie.spieler[dran]}</strong></p>
    {/if}
    {#if mitChips}
      {@const uebrig = logik.chipsUebrig(partie, dran)}
      <button
        class="chip-knopf"
        disabled={!logik.kannChipEinsetzen(partie, dran)}
        onclick={() => zustand.chipEinsetzen(dran)}
      >
        {#if logik.chipImZug(partie, dran)}
          Chip für diesen Zug eingesetzt
        {:else if uebrig === 0}
          Keine Chips mehr
        {:else}
          Zusatzwurf-Chip einsetzen <small>noch {uebrig}</small>
        {/if}
      </button>
    {/if}
  </div>
{/if}

<div
  class="block"
  class:breit
  class:mit-chips={mitChips}
  style:--spalten={partie.spieler.length}
  style:--feldspalte={eng ? '6.5rem' : '7.5rem'}
>
  <table>
    <caption class="sr-only">Spielblock</caption>
    <thead>
      <tr>
        <th scope="col" class="ecke"><span class="sr-only">Kästchen</span></th>
        {#each partie.spieler as name, i (i)}
          <th scope="col" class="name" class:dran={i === dran} title={name}>
            <span class="kopfname">{name}</span>
            {#if mitChips}
              {@const uebrig = logik.chipsUebrig(partie, i)}
              <span class="chips" aria-label="{uebrig} von {rw.chips} Chips übrig"
                >{'●'.repeat(uebrig)}{'○'.repeat(rw.chips - uebrig)}</span
              >
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rw.felderOben as feld (feld)}
        {@render feldZeile(feld)}
      {/each}
      {@render summenZeile('Summe oben', logik.summeOben)}
      <tr class="summe">
        <th scope="row">Bonus <small>ab {rw.bonusSchwelle}</small></th>
        {#each partie.bloecke as block, i (i)}
          {@const b = logik.bonusStand(block)}
          <td class:dran={i === dran}>
            {#if b.stand === 'erreicht'}
              {rw.bonusPunkte}
            {:else if b.stand === 'verpasst'}
              0
            {:else}
              <small class="fehlt">noch {b.fehlt}</small>
            {/if}
          </td>
        {/each}
      </tr>
    </tbody>
    <tbody>
      {#each rw.felderUnten as feld (feld)}
        {@render feldZeile(feld)}
      {/each}
      {@render summenZeile('Summe unten', logik.summeUnten)}
      {@render summenZeile('Gesamt', logik.gesamt, true)}
    </tbody>
  </table>
</div>

<div class="aktionen">
  <button class="rueckgaengig" disabled={!letzter} onclick={() => zustand.rueckgaengig()}>
    Rückgängig
    {#if letzter}
      <small
        >{partie.spieler[letzter.spieler]} · {istChipSchritt(letzter)
          ? 'Zusatzwurf-Chip'
          : rw.info[letzter.feld].name}</small
      >
    {/if}
  </button>
  {#if !fertig}
    <button class="beenden" onclick={partieBeenden}>Beenden</button>
  {/if}
</div>

{#if auswahl}
  {@const a = auswahl}
  <WertAuswahl
    regelwerk={rw}
    spielerName={partie.spieler[a.spieler]}
    feld={a.feld}
    aktuell={partie.bloecke[a.spieler][a.feld]}
    onwahl={(wert) => zustand.setze(a.spieler, a.feld, wert)}
    onschliessen={() => (auswahl = null)}
  />
{/if}

{#snippet feldZeile(feld: string)}
  <tr>
    <th scope="row">{rw.info[feld].name}</th>
    {#each partie.bloecke as block, i (i)}
      <td class:dran={i === dran}>
        <button
          class="zelle"
          class:gestrichen={block[feld] === 0}
          aria-label={beschreibung(i, feld, block[feld])}
          onclick={() => (auswahl = { spieler: i, feld })}>{anzeige(block[feld])}</button
        >
      </td>
    {/each}
  </tr>
{/snippet}

{#snippet summenZeile(titel: string, rechne: (e: Eintraege) => number, gross = false)}
  <tr class="summe" class:gesamt={gross}>
    <th scope="row">{titel}</th>
    {#each partie.bloecke as block, i (i)}
      <td class:dran={i === dran}>{rechne(block)}</td>
    {/each}
  </tr>
{/snippet}

<style>
  .zug-zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 0.75rem;
    margin: 0.75rem 0 0.5rem;
  }
  .dran-zeile {
    margin: 0;
    font-size: 1.05rem;
  }
  .chip-knopf {
    min-height: 2.75rem;
    padding: 0.3rem 0.9rem;
    border: 2px solid var(--akzent-schrift);
    border-radius: 999px;
    background: var(--karte);
    color: var(--akzent-schrift);
    font: inherit;
    font-weight: 700;
  }
  .chip-knopf small {
    font-weight: 500;
    opacity: 0.85;
  }
  .chip-knopf:disabled {
    border-color: var(--linie);
    color: var(--tinte-leise);
    font-weight: 600;
  }
  .chip-knopf:not(:disabled):active {
    transform: scale(0.97);
  }
  .dran-zeile strong {
    color: var(--akzent-schrift);
  }

  .block {
    margin: 0.5rem 0 0;
  }
  /* Bis zur Grenze je Textgröße (lib/einstellungen.ts) teilen sich die Spalten die Breite, auch
     auf 360-px-Handys ohne Wischen. Darüber wird der Block seitlich gewischt; die Feldnamen
     bleiben links stehen. */
  .block.breit {
    overflow-x: auto;
  }

  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    background: var(--karte);
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0;
    border-bottom: 1px solid var(--linie);
    text-align: center;
  }
  td {
    border-left: 1px solid var(--linie);
  }

  /* Spaltenköpfe bleiben unter der Kopfzeile stehen, solange nichts seitlich scrollt. */
  thead th {
    position: sticky;
    top: var(--kopf-hoehe);
    z-index: 2;
    height: 2.75rem;
    padding: 0 0.2rem;
    background: var(--papier);
    border-bottom: 2px solid var(--tinte);
    font-size: 0.85rem;
  }
  .mit-chips thead th {
    height: 3.4rem;
  }
  /* Übrige Zusatzwurf-Chips unter dem Namen */
  .chips {
    display: block;
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    line-height: 1.2;
  }
  /* Namen höchstens zweizeilig, notfalls mitten im Wort umbrochen */
  .kopfname {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
    line-height: 1.15;
  }
  thead th.ecke {
    width: var(--feldspalte);
    left: 0;
    z-index: 3;
  }
  .breit table {
    min-width: calc(var(--feldspalte) + var(--spalten) * 3.5rem);
  }
  /* Im wischbaren Block ist der Rahmen selbst der Scroll-Bereich: dort nicht nach unten versetzen. */
  .breit thead th {
    top: 0;
  }
  thead th.dran {
    background: var(--akzent);
    color: #fff;
    border-radius: 0.5rem 0.5rem 0 0;
  }

  /* Feldnamen links; beim seitlichen Wischen bleiben sie stehen. */
  tbody th {
    position: sticky;
    left: 0;
    z-index: 1;
    padding: 0 0.5rem;
    background: var(--karte);
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.15;
    text-align: left;
  }
  tbody th small {
    font-weight: 400;
    color: var(--tinte-leise);
  }

  td.dran {
    background: var(--akzent-hell);
  }

  .zelle {
    display: block;
    width: 100%;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 1.1rem;
    font-weight: 600;
  }
  .zelle:active {
    background: var(--akzent-hell);
  }
  .zelle.gestrichen {
    color: var(--tinte-leise);
  }

  .summe th,
  .summe td {
    height: 2.25rem;
    background: var(--papier);
    font-weight: 700;
  }
  .summe td.dran {
    background: linear-gradient(var(--akzent-hell), var(--akzent-hell)), var(--papier);
  }
  .fehlt {
    display: block;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.1;
    color: var(--tinte-leise);
  }
  .gesamt th,
  .gesamt td {
    height: 2.75rem;
    border-top: 3px double var(--tinte);
    border-bottom: 0;
    font-size: 1.15rem;
    font-weight: 800;
  }

  /* Rückgängig bleibt unten im Griff, egal wo man gerade im Block ist. */
  .aktionen {
    position: sticky;
    bottom: 0;
    z-index: 4;
    display: flex;
    gap: 0.5rem;
    margin-top: 0.75rem;
    padding: 0.5rem 0 calc(0.5rem + env(safe-area-inset-bottom));
    background: var(--papier);
    border-top: 1px solid var(--linie);
  }
  .aktionen button {
    min-height: 3rem;
    border: 1px solid var(--linie);
    border-radius: 0.8rem;
    background: var(--karte);
    font: inherit;
    font-weight: 700;
    color: inherit;
  }
  .rueckgaengig {
    flex: 1;
    display: grid;
    align-content: center;
    min-width: 0;
    line-height: 1.2;
  }
  .rueckgaengig small {
    font-weight: 400;
    color: var(--tinte-leise);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rueckgaengig:disabled {
    opacity: 0.45;
  }
  .beenden {
    padding: 0 1rem;
    color: var(--tinte-leise);
  }
</style>
