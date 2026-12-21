<!--
  Der Block im Look „Glas & Karten" (E21): Kopfleiste mit Namen und Gesamtpunkten, darunter die
  Karten „Oben" und „Unten", unten eine schwebende Leiste (wer dran ist, Rückgängig, Beenden).
  Eine Spalte pro Spieler; Kästchen antippen → Wert wählen. Bei Spielen mit Zusatzwurf-Chips
  (Kniffel Extreme) zeigt der Spaltenkopf die übrigen Chips, und der Spieler am Zug kann einen
  einsetzen. Gerechnet wird in partie.ts/regelwerk.ts.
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
  const runde = $derived(logik.runde(partie))
  const fertig = $derived(logik.istPartieFertig(partie))
  const letzter = $derived(stand.verlauf.at(-1))
  const mitChips = $derived(rw.chips > 0)
  /** Platz je Spieler während der Partie (Gleichstand teilt sich den Platz); allein: keiner. */
  const plaetze = $derived(
    partie.spieler.length > 1 ? new Map(logik.endstand(partie).map((e) => [e.spieler, e.platz])) : null,
  )
  /** Hervorgehoben wird Platz 1 erst, wenn nicht alle gleichauf sind. */
  const jemandVorn = $derived(plaetze !== null && [...plaetze.values()].some((p) => p > 1))
  const spalten = $derived(partie.spieler.length + 1)
  /** Mehr Spieler passen nicht nebeneinander aufs Handy (bei normaler Schrift 6): dann seitlich wischen. */
  const breit = $derived(partie.spieler.length > einstellungen.spaltenOhneWischen)
  /** Wird es eng (normale Schrift: ab 5 Spielern), rückt die Spalte mit den Feldnamen zusammen. */
  const eng = $derived(partie.spieler.length > einstellungen.spaltenOhneWischen - 2)
  /** Kästchen mit genau einem Punktwert (z. B. Full House: 25) bekommen ein Häkchen, wenn sie zählen. */
  const fest = $derived(new Set(rw.felder.filter((feld) => rw.erlaubteWerte(feld).length === 2)))

  let auswahl = $state<{ spieler: number; feld: string } | null>(null)

  function anzeige(wert: number | undefined) {
    return wert === undefined ? '' : wert === 0 ? '–' : String(wert)
  }

  function beschreibung(spieler: number, feld: string, wert: number | undefined) {
    const was = wert === undefined ? 'leer' : wert === 0 ? 'gestrichen' : `${wert} Punkte`
    return `${partie.spieler[spieler]}, ${rw.info[feld].name}: ${was}`
  }

  /** „51/63" unter der Summe oben, solange der Bonus noch zu schaffen ist */
  function bonusWeg(block: Eintraege) {
    return logik.bonusStand(block).stand === 'offen' ? `${logik.summeOben(block)}/${rw.bonusSchwelle}` : undefined
  }

  function partieBeenden() {
    if (confirm('Partie wirklich beenden? Die Punkte dieser Partie gehen verloren.')) zustand.beenden()
  }
</script>

{#if fertig}
  <Endstand {zustand} {partie} />
{:else if mitChips && dran !== null}
  {@const uebrig = logik.chipsUebrig(partie, dran)}
  <div class="zug-zeile">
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
  </div>
{/if}

<div
  class="block"
  class:breit
  class:mit-chips={mitChips}
  class:mit-plaetzen={plaetze !== null}
  style:--spalten={partie.spieler.length}
  style:--feldspalte={eng ? '6.5rem' : '7.5rem'}
>
  <table>
    <caption class="sr-only">Spielblock</caption>
    <thead>
      <tr>
        <th scope="col" class="ecke">
          <span class="sr-only">Kästchen</span>
          <!-- gleiche Zeilen wie in den Namenszellen, damit „Gesamt" neben den Punkten steht -->
          <span class="kopfname" aria-hidden="true">&nbsp;</span>
          <span class="kopfpunkte ecke-text" aria-hidden="true">Gesamt</span>
          {#if plaetze}<span class="kopfplatz ecke-text" aria-hidden="true">Platz</span>{/if}
          {#if mitChips}<span class="chips-platz" aria-hidden="true">&nbsp;</span>{/if}
        </th>
        {#each partie.spieler as name, i (i)}
          <th scope="col" class="name" class:dran={i === dran} title={name}>
            <span class="kopfname">{name}</span>
            <span class="kopfpunkte">{logik.gesamt(partie.bloecke[i])}</span>
            {#if plaetze}
              {@const platz = plaetze.get(i)}
              <span class="kopfplatz" class:vorn={platz === 1 && jemandVorn}><span class="sr-only">Platz </span>{platz}.</span>
            {/if}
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
      {@render teilTitel('Oben')}
      {#each rw.felderOben as feld (feld)}
        {@render feldZeile(feld)}
      {/each}
      <tr class="summe">
        <th scope="row">Summe oben</th>
        {#each partie.bloecke as block, i (i)}
          <td class:dran={i === dran} data-bonusweg={bonusWeg(block)}>{logik.summeOben(block)}</td>
        {/each}
      </tr>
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
      {@render teilTitel('Unten')}
      {#each rw.felderUnten as feld (feld)}
        {@render feldZeile(feld)}
      {/each}
      {@render summenZeile('Summe unten', logik.summeUnten)}
      {@render summenZeile('Gesamt', logik.gesamt, true)}
    </tbody>
  </table>
</div>

<div class="aktionen" class:nur-knoepfe={dran === null || runde === null}>
  {#if dran !== null && runde !== null}
    {#if partie.spieler.length > 1}
      <p class="dran-zeile">
        <span><strong>{partie.spieler[dran]}</strong> ist dran</span>
        <small>Runde {runde} von {rw.felder.length}</small>
      </p>
    {:else}
      <p class="runde-zeile">Runde {runde} von {rw.felder.length}</p>
    {/if}
  {/if}
  <div class="knoepfe">
    <button class="rueckgaengig" disabled={!letzter} onclick={() => zustand.rueckgaengig()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
      <span class="rueck-text">
        Rückgängig
        {#if letzter}
          <small
            >{partie.spieler[letzter.spieler]} · {istChipSchritt(letzter)
              ? 'Zusatzwurf-Chip'
              : rw.info[letzter.feld].name}</small
          >
        {/if}
      </span>
    </button>
    {#if !fertig}
      <button class="glasknopf beenden" aria-label="Partie beenden" onclick={partieBeenden}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 21V4" />
          <path d="M5 4h13l-2.5 4.5L18 13H5" />
        </svg>
      </button>
    {/if}
  </div>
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

{#snippet teilTitel(titel: string)}
  <tr class="teil">
    <th scope="rowgroup" colspan={spalten}><span>{titel}</span></th>
  </tr>
{/snippet}

{#snippet feldZeile(feld: string)}
  <tr>
    <th scope="row">{rw.info[feld].name}</th>
    {#each partie.bloecke as block, i (i)}
      <td class:dran={i === dran}>
        <button
          class="zelle"
          class:leer={block[feld] === undefined}
          class:gestrichen={block[feld] === 0}
          class:fest={fest.has(feld) && (block[feld] ?? 0) > 0}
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
  /* Chip-Knopf (Kniffel Extreme) über dem Block */
  .zug-zeile {
    display: flex;
    justify-content: flex-end;
    margin: 0.75rem 0 0;
  }
  .chip-knopf {
    min-height: 2.75rem;
    padding: 0.3rem 1rem;
    border: 1.5px solid var(--akzent-schrift);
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

  .block {
    margin: 0.75rem 0 0;
  }
  /* Bis zur Grenze je Textgröße (lib/einstellungen.ts) teilen sich die Spalten die Breite, auch
     auf 360-px-Handys ohne Wischen. Darüber wird der Block seitlich gewischt; die Feldnamen
     bleiben links stehen. */
  .block.breit {
    overflow-x: auto;
  }
  .breit table {
    min-width: calc(var(--feldspalte) + var(--spalten) * 3.5rem);
  }

  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0;
    text-align: center;
  }

  /* Kopfleiste: eine Pille mit allen Namen und Gesamtpunkten; bleibt unter der Kopfzeile stehen. */
  thead th {
    position: sticky;
    top: var(--kopf-hoehe);
    z-index: 2;
    height: 3.6rem;
    padding: 0.3rem 0.15rem;
    /* Grund hinter der Pille, oben und unten etwas mehr: an den runden Enden und direkt unter
       der Pille scheint beim Scrollen nichts durch */
    background: var(--papier);
    box-shadow:
      0 -0.35rem 0 var(--papier),
      0 0.35rem 0 var(--papier);
    font-size: 0.85rem;
    line-height: 1.15;
  }
  /* Die Pille selbst: je Zelle ein Stück, außen gerundet */
  thead th::before {
    content: '';
    position: absolute;
    inset: 0;
    border-top: 1px solid var(--glas-rand);
    border-bottom: 1px solid var(--glas-rand);
    background: var(--karte-hoch);
  }
  thead th:first-child::before {
    border-left: 1px solid var(--glas-rand);
    border-radius: 1.8rem 0 0 1.8rem;
  }
  thead th:last-child::before {
    border-right: 1px solid var(--glas-rand);
    border-radius: 0 1.8rem 1.8rem 0;
  }
  .mit-chips thead th {
    height: 4.4rem;
  }
  .mit-plaetzen thead th {
    height: 4.4rem;
  }
  .mit-plaetzen.mit-chips thead th {
    height: 5.2rem;
  }
  /* Im wischbaren Block ist der Rahmen selbst der Scroll-Bereich: dort nicht nach unten versetzen. */
  .breit thead th {
    top: 0;
  }
  thead th.ecke {
    width: var(--feldspalte);
    left: 0;
    z-index: 3;
    padding-left: 1rem;
    text-align: left;
  }
  thead th > span:not(.sr-only) {
    position: relative;
    z-index: 1;
  }
  /* Wer dran ist: Fläche in der Spielfarbe, eingerückt in der Pille (deren Rand läuft durch) */
  thead th.dran {
    color: #fff;
  }
  thead th.dran::after {
    content: '';
    position: absolute;
    inset: 0.25rem 0.15rem;
    border-radius: 1.4rem;
    background: var(--akzent);
  }
  /* Namen höchstens zweizeilig, notfalls mitten im Wort umbrochen */
  .kopfname {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
    font-weight: 600;
  }
  .kopfpunkte {
    display: block;
    font-size: 1.05rem;
    font-weight: 700;
    line-height: 1.25;
  }
  .ecke .kopfname {
    visibility: hidden;
  }
  /* Platz während der Partie, unter den Punkten; wer vorn liegt, kräftiger */
  .kopfplatz {
    display: block;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--tinte-leise);
  }
  .kopfplatz.vorn {
    font-weight: 800;
    color: var(--tinte);
  }
  thead th.dran .kopfplatz {
    color: inherit;
  }
  .ecke-text {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--tinte-leise);
  }
  /* Übrige Zusatzwurf-Chips unter den Punkten */
  .chips,
  .chips-platz {
    display: block;
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    line-height: 1.2;
  }

  /* Titel „Oben"/„Unten" über den Karten */
  tr.teil th {
    padding: 1.1rem 0 0.45rem;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--tinte-leise);
    text-align: left;
  }
  tr.teil th span {
    position: sticky;
    left: 0.35rem;
    padding-left: 0.35rem;
  }

  /* Die Karten: Zellen auf --karte, feine Linien zwischen den Zeilen, runde Ecken */
  tbody tr:not(.teil) > * {
    background: var(--karte);
    border-bottom: 1px solid var(--linie);
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  tbody tr.teil + tr > :first-child {
    border-top-left-radius: 1.1rem;
  }
  tbody tr.teil + tr > :last-child {
    border-top-right-radius: 1.1rem;
  }
  tbody tr:last-child > :first-child {
    border-bottom-left-radius: 1.1rem;
  }
  tbody tr:last-child > :last-child {
    border-bottom-right-radius: 1.1rem;
  }

  /* Feldnamen links; beim seitlichen Wischen bleiben sie stehen. */
  tbody tr:not(.teil) th {
    position: sticky;
    left: 0;
    z-index: 1;
    padding: 0 0.4rem 0 0.9rem;
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.15;
    text-align: left;
  }
  tbody th small {
    font-weight: 400;
    color: var(--tinte-leise);
  }

  .zelle {
    position: relative;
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
    background: var(--glas);
  }
  .zelle.gestrichen {
    color: var(--tinte-leise);
  }
  /* Leeres Kästchen: eine Mulde zum Antippen; beim Spieler am Zug in der Spielfarbe umrandet */
  .zelle.leer::before {
    content: '';
    position: absolute;
    inset: 0.35rem 0.2rem;
    border-radius: 0.6rem;
    background: var(--glas);
  }
  td.dran .zelle.leer::before {
    background: var(--akzent-hell);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--akzent-schrift) 60%, transparent);
  }
  /* Festwert gezählt (z. B. Full House 25): kleines Häkchen davor */
  .zelle.fest::before {
    content: '✓';
    margin-right: 0.1em;
    font-size: 0.65em;
    font-weight: 800;
    vertical-align: 0.15em;
    color: var(--tisch);
  }

  .summe th,
  .summe td {
    height: 2.5rem;
    font-weight: 700;
  }
  .summe td.dran {
    color: var(--akzent-schrift);
  }
  /* Weg zum Bonus, z. B. „51/63" (steht nicht im Text der Zelle, nur als Anzeige) */
  td[data-bonusweg] {
    height: 3rem;
    line-height: 1.15;
  }
  td[data-bonusweg]::after {
    content: attr(data-bonusweg);
    display: block;
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--tinte-leise);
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
    height: 3rem;
    font-size: 1.15rem;
    font-weight: 800;
  }

  /* Schwebende Leiste: bleibt unten im Griff, egal wo man im Block ist. */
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
    padding: 0.45rem 0.45rem 0.45rem 0.9rem;
    border: 1px solid var(--glas-rand);
    border-radius: 1.9rem;
    background: color-mix(in srgb, var(--karte-hoch) 92%, transparent);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
    box-shadow: 0 0.25rem 1.2rem rgb(0 0 0 / 0.08);
  }
  /* Ohne „dran"-Zeile (Endstand) nur so breit wie die Knöpfe, rechts */
  .aktionen.nur-knoepfe {
    width: fit-content;
    margin-left: auto;
    padding-left: 0.45rem;
  }
  .dran-zeile,
  .runde-zeile {
    flex: 1 1 5rem;
    min-width: 0;
    margin: 0;
    line-height: 1.2;
  }
  .dran-zeile span {
    display: block;
    font-weight: 600;
  }
  .dran-zeile strong {
    color: var(--akzent-schrift);
  }
  .dran-zeile small {
    display: block;
    font-size: 0.8rem;
    color: var(--tinte-leise);
  }
  .runde-zeile {
    font-weight: 600;
  }
  /* Rückgängig und Beenden brechen nur gemeinsam in eine zweite Zeile um */
  .knoepfe {
    flex: 0 1 auto;
    display: flex;
    gap: 0.4rem;
    min-width: 0;
    margin-left: auto;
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
    color: var(--tinte);
    font: inherit;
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
  .beenden svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
