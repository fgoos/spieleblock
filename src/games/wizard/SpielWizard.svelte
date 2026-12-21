<!--
  Wizard im Look „Glas & Karten": oben die laufende Runde (Ansagen, dann Stiche), darunter
  Gesamtstand und Rundenübersicht, unten die schwebende Leiste. Gerechnet wird in regeln.ts,
  gespeichert in zustand.svelte.ts.
-->
<script lang="ts">
  import Aufstellung from '../../lib/Aufstellung.svelte'
  import { ergebnis } from '../../lib/verlauf'
  import { verlauf } from '../../lib/verlauf.svelte'
  import { geber, MAX_SPIELER, MIN_SPIELER, rundenpunkte, rundenzahl } from './regeln'
  import RundenEingabe from './RundenEingabe.svelte'
  import { spielWizard as z } from './zustand.svelte'

  const p = $derived(z.partie)
  const schritt = $derived(z.schritt)
  const stand = $derived(p ? ergebnis(p.spieler, z.punkte) : [])
  const rangfolge = $derived(stand.map((s, i) => ({ ...s, i })).sort((a, b) => a.platz - b.platz || a.i - b.i))
  const gezaehlt = $derived(p ? p.runden.filter((r) => r.stiche !== null) : [])
  const letzte = $derived(p?.runden.at(-1))

  function beenden() {
    if (confirm('Partie beenden? Die Punkte dieser Partie gehen verloren.')) z.beenden()
  }
</script>

<!-- Spielfarbe: als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<div class="spiel" style:--akzent="#8a4b08" style:--akzent-hell="rgb(138 75 8 / 0.12)">
  {#if z.speichertNicht}
    <p class="warnung" role="status">
      Dieser Browser speichert die Partie gerade nicht. Schließt du die App, geht sie verloren.
    </p>
  {/if}

  {#if z.geladen}
    {#if p && schritt}
      {#if schritt.art === 'ende'}
        <section class="endstand" aria-labelledby="endstand-titel" aria-live="polite">
          <h2 id="endstand-titel">Endstand</h2>
          <ol>
            {#each rangfolge as s (s.i)}
              <li class:sieg={s.platz === 1}>
                <span class="platz">{s.platz}.</span>
                <span class="name">{s.name}</span>
                <span class="punkte">{s.punkte}</span>
              </li>
            {/each}
          </ol>
          <div class="knoepfe">
            <button class="haupt" onclick={() => z.starten(z.letzteNamen)}>Nochmal spielen</button>
            <button onclick={() => z.beenden()}>Andere Spieler</button>
          </div>
          <button class="zum-verlauf" onclick={() => (verlauf.offen = true)}>Verlauf &amp; Bestenliste ansehen</button>
        </section>
      {:else}
        {#key `${schritt.art}-${schritt.runde}`}
          <RundenEingabe
            art={schritt.art}
            runde={schritt.runde}
            von={rundenzahl(p.spieler.length)}
            spieler={p.spieler}
            geber={geber(p, schritt.runde)}
            start={schritt.art === 'stiche' && letzte ? letzte.ansagen : p.spieler.map(() => 0)}
            onweiter={(werte) => (schritt.art === 'ansagen' ? z.sageAn(werte) : z.zaehleStiche(werte))}
          />
        {/key}

        <section class="gesamt" aria-labelledby="gesamt-titel">
          <h2 class="abschnitt" id="gesamt-titel">Gesamtstand</h2>
          <ol>
            {#each rangfolge as s (s.i)}
              <li class:vorn={s.platz === 1 && gezaehlt.length > 0}>
                <span class="platz">{s.platz}.</span>
                <span class="name">{s.name}</span>
                <span class="punkte">{s.punkte}</span>
              </li>
            {/each}
          </ol>
        </section>
      {/if}

      {#if gezaehlt.length > 0}
        <section class="uebersicht" aria-labelledby="uebersicht-titel">
          <h2 class="abschnitt" id="uebersicht-titel">Rundenübersicht</h2>
          <div class="tabelle">
            <table>
              <thead>
                <tr>
                  <th scope="col">Runde</th>
                  {#each p.spieler as name, i (i)}<th scope="col">{name}</th>{/each}
                </tr>
              </thead>
              <tbody>
                {#each gezaehlt as r, k (k)}
                  <tr>
                    <th scope="row">{k + 1}</th>
                    {#each p.spieler as _, i (i)}
                      {@const pk = rundenpunkte(r.ansagen[i], r.stiche![i])}
                      <td class:plus={pk > 0}>
                        <span class="rp">{pk > 0 ? `+${pk}` : pk}</span>
                        <span class="as">{r.ansagen[i]}/{r.stiche![i]}</span>
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          <p class="erklaerung">Klein darunter: angesagt / bekommen.</p>
        </section>
      {/if}

      <div class="aktionen">
        <p class="stand">{z.status}</p>
        <div class="knoepfe-leiste">
          <button class="rueckgaengig" disabled={!letzte} onclick={() => z.rueckgaengig()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
            <span class="rueck-text">
              Rückgängig
              {#if letzte}<small>{letzte.stiche ? 'Stiche' : 'Ansagen'} Runde {p.runden.length}</small>{/if}
            </span>
          </button>
          {#if schritt.art !== 'ende'}
            <button class="glasknopf beenden" aria-label="Partie beenden" onclick={beenden}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 21V4" />
                <path d="M5 4h13l-2.5 4.5L18 13H5" />
              </svg>
            </button>
          {/if}
        </div>
      </div>
    {:else}
      <Aufstellung
        letzteNamen={z.letzteNamen}
        min={MIN_SPIELER}
        max={MAX_SPIELER}
        onstarten={(namen) => z.starten(namen)}
      >
        Wizard spielt man zu dritt bis zu sechst. Die Reihenfolge hier ist die Sitzordnung; der
        Erste gibt in Runde 1.
      </Aufstellung>
    {/if}
  {/if}
</div>

<style>
  /* Akzent als Schrift: im Dunkeln aufgehellt (wie im Würfelblock) */
  .spiel {
    --akzent-schrift: var(--akzent);
  }
  :global([data-schema='dunkel']) .spiel {
    --akzent-schrift: color-mix(in srgb, var(--akzent), white 40%);
  }

  section {
    margin-top: 1.25rem;
  }
  /* Ranglisten (Gesamtstand und Endstand) als Karte */
  ol {
    margin: 0;
    padding: 0.25rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 2rem minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 0.5rem;
    padding: 0.6rem 0;
    font-size: 1.05rem;
  }
  li + li {
    border-top: 1px solid var(--linie);
  }
  .platz {
    color: var(--tinte-leise);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .punkte {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .vorn,
  .sieg {
    font-weight: 800;
    color: var(--akzent-schrift);
  }
  .vorn .platz,
  .sieg .platz {
    color: inherit;
  }

  .endstand {
    display: grid;
    gap: 0.75rem;
    margin-top: 0.9rem;
    padding: 1.1rem 1.1rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  .endstand h2 {
    margin: 0;
    font-size: 1.25rem;
  }
  .endstand ol {
    padding: 0;
  }
  .sieg {
    font-size: 1.25rem;
  }
  .knoepfe {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .knoepfe button {
    flex: 1 1 auto;
    min-height: 3rem;
    padding: 0 1rem;
    border: 1px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    color: inherit;
    font: inherit;
    font-weight: 700;
    white-space: nowrap;
  }
  .knoepfe .haupt {
    border-color: var(--akzent);
    background: var(--akzent);
    color: #fff;
  }
  .zum-verlauf {
    min-height: 2.75rem;
    border: 0;
    background: none;
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
  }

  /* Rundenübersicht: wischbar, wenn sie nicht passt */
  .tabelle {
    overflow-x: auto;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0.45rem 0.4rem;
    border-bottom: 1px solid var(--linie);
    text-align: center;
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  thead th {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--tinte-leise);
    overflow-wrap: anywhere;
  }
  tbody th {
    color: var(--tinte-leise);
    font-weight: 600;
  }
  .rp {
    display: block;
    font-weight: 700;
  }
  td.plus .rp {
    color: var(--akzent-schrift);
  }
  .as {
    display: block;
    font-size: 0.75rem;
    color: var(--tinte-leise);
  }
  .erklaerung {
    margin: 0.4rem 0.25rem 0;
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }

  /* Schwebende Leiste wie in den anderen Spielen */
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
    flex: 1 1 6rem;
    min-width: 0;
    margin: 0;
    font-weight: 600;
    line-height: 1.2;
  }
  .knoepfe-leiste {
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
