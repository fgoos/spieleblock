<!--
  Phase 10 im Look „Glas & Karten": oben die laufende Runde (je Spieler: Phase geschafft? und
  Strafpunkte über Kartenknöpfe), darunter Stand und Rundenübersicht, unten die schwebende
  Leiste. Gerechnet wird in regeln.ts, gespeichert in zustand.svelte.ts.
-->
<script lang="ts">
  import Aufstellung from '../../lib/Aufstellung.svelte'
  import { verlauf } from '../../lib/verlauf.svelte'
  import { geschafft, istVorbei, KARTENPUNKTE, MAX_SPIELER, MIN_SPIELER, PHASEN, phaseVon, plaetze, strafpunkte } from './regeln'
  import { spielPhase10 as z } from './zustand.svelte'

  const p = $derived(z.partie)
  const entwurf = $derived(z.entwurf)
  const vorbei = $derived(p ? istVorbei(p) : false)
  const pl = $derived(p ? plaetze(p) : [])
  const sp = $derived(p ? strafpunkte(p) : [])
  const rangfolge = $derived(
    p ? p.spieler.map((name, i) => ({ name, i, platz: pl[i], phasen: geschafft(p, i), punkte: sp[i] })).sort((a, b) => a.platz - b.platz || a.i - b.i) : [],
  )
  /** Gleichstand an der Spitze bei Spielende: laut Anleitung entscheidet ein Stechen */
  const stechen = $derived(vorbei && rangfolge.filter((r) => r.platz === 1).length > 1)

  function beenden() {
    if (confirm('Partie beenden? Die Punkte dieser Partie gehen verloren.')) z.beenden()
  }
</script>

<!-- Spielfarbe: als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<div class="spiel" style:--akzent="#2d6a2e" style:--akzent-hell="rgb(45 106 46 / 0.12)">
  {#if z.speichertNicht}
    <p class="warnung" role="status">
      Dieser Browser speichert die Partie gerade nicht. Schließt du die App, geht sie verloren.
    </p>
  {/if}

  {#if z.geladen}
    {#if p}
      {#if vorbei}
        <section class="endstand" aria-labelledby="endstand-titel" aria-live="polite">
          <h2 id="endstand-titel">Endstand</h2>
          <ol>
            {#each rangfolge as r (r.i)}
              <li class:sieg={r.platz === 1}>
                <span class="platz">{r.platz}.</span>
                <span class="name">{r.name}</span>
                <span class="phase">{r.phasen === 10 ? 'Phase 10 ✓' : `Phase ${r.phasen + 1}`}</span>
                <span class="punkte">{r.punkte}</span>
              </li>
            {/each}
          </ol>
          {#if stechen}
            <p class="hinweis-text">Gleichstand an der Spitze: Laut Anleitung entscheidet ein Stechen um Phase 10.</p>
          {/if}
          <div class="knoepfe">
            <button class="haupt" onclick={() => z.starten(z.letzteNamen)}>Nochmal spielen</button>
            <button onclick={() => z.beenden()}>Andere Spieler</button>
          </div>
          <button class="zum-verlauf" onclick={() => (verlauf.offen = true)}>Verlauf &amp; Bestenliste ansehen</button>
        </section>
      {:else if entwurf}
        <section class="runde" aria-labelledby="runde-titel">
          <h2 id="runde-titel">Runde {p.runden.length + 1}</h2>
          <p class="frage">Wer hat seine Phase geschafft, und was hat jeder noch auf der Hand?</p>
          <ul>
            {#each p.spieler as name, i (i)}
              {@const phase = phaseVon(p, i)}
              <li class="eintrag">
                <div class="kopf">
                  <span class="name">{name}</span>
                  <span class="phase-text">Phase {phase}: {PHASEN[phase - 1]}</span>
                </div>
                <div class="zeile">
                  <button
                    class="geschafft"
                    aria-pressed={entwurf.geschafft[i]}
                    aria-label="{name}: Phase {phase} geschafft"
                    onclick={() => z.umschalten(i)}
                    >{entwurf.geschafft[i] ? '✓ Geschafft' : 'Geschafft?'}</button
                  >
                  <span class="strafe-gruppe">
                    <span class="strafe" aria-live="polite"
                      ><span class="sr-only">{name}: </span>{entwurf.punkte[i]} <small>Strafpunkte</small></span
                    >
                    {#if entwurf.punkte[i] > 0}
                      <button class="leeren" aria-label="{name}: Strafpunkte auf 0" onclick={() => z.punkteNull(i)}>leeren</button>
                    {/if}
                  </span>
                </div>
                <div class="karten" role="group" aria-label="{name}: Karten auf der Hand">
                  {#each KARTENPUNKTE as k (k.wert)}
                    <button class="karte" aria-label="{name}: Karte {k.karte}, plus {k.wert}" onclick={() => z.zaehleKarte(i, k.wert)}
                      ><span>+{k.wert}</span><small>{k.karte}</small></button
                    >
                  {/each}
                </div>
              </li>
            {/each}
          </ul>
          <button class="weiter" onclick={() => z.schliesseRunde()}>Runde abschließen</button>
        </section>
      {/if}

      {#if !vorbei}
        <section aria-labelledby="stand-titel">
          <h2 class="abschnitt" id="stand-titel">Stand</h2>
          <ol>
            {#each rangfolge as r (r.i)}
              <li class:vorn={r.platz === 1 && p.runden.length > 0}>
                <span class="platz">{r.platz}.</span>
                <span class="name">{r.name}</span>
                <span class="phase">Phase {r.phasen + 1}</span>
                <span class="punkte">{r.punkte}</span>
              </li>
            {/each}
          </ol>
        </section>
      {/if}

      {#if p.runden.length > 0}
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
                {#each p.runden as r, k (k)}
                  <tr>
                    <th scope="row">{k + 1}</th>
                    {#each p.spieler as _, i (i)}
                      <td class:ja={r.geschafft[i]}>
                        <span class="g">{r.geschafft[i] ? '✓' : '–'}</span>
                        <span class="pk">{r.punkte[i]}</span>
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          <p class="erklaerung">✓ = Phase geschafft, darunter die Strafpunkte der Runde.</p>
        </section>
      {/if}

      <div class="aktionen">
        <p class="stand">{z.status}</p>
        <div class="knoepfe-leiste">
          <button class="rueckgaengig" disabled={p.runden.length === 0} onclick={() => z.rueckgaengig()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
            <span class="rueck-text">
              Rückgängig
              {#if p.runden.length > 0}<small>Runde {p.runden.length}</small>{/if}
            </span>
          </button>
          {#if !vorbei}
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
        Phase 10 spielt man zu zweit bis zu sechst, ein Handy für alle.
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

  /* Laufende Runde */
  .runde {
    display: grid;
    gap: 0.6rem;
    margin-top: 0.9rem;
    padding: 1rem 1rem 1.1rem;
    border-radius: 1.375rem;
    background: var(--karte);
  }
  .runde h2 {
    margin: 0;
    font-size: 1.25rem;
  }
  .frage {
    margin: 0;
    color: var(--tinte-leise);
  }
  .runde ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .eintrag {
    display: grid;
    gap: 0.45rem;
    padding: 0.75rem 0;
  }
  .eintrag + .eintrag {
    border-top: 1px solid var(--linie);
  }
  .kopf {
    display: grid;
    line-height: 1.25;
  }
  .kopf .name {
    font-weight: 700;
  }
  .phase-text {
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }
  .zeile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .geschafft {
    min-height: 2.75rem;
    padding: 0 1rem;
    border: 1.5px solid var(--glas-rand);
    border-radius: 999px;
    background: var(--glas);
    color: inherit;
    font: inherit;
    font-weight: 700;
  }
  .geschafft[aria-pressed='true'] {
    border-color: var(--akzent);
    background: var(--akzent);
    color: #fff;
  }
  .strafe {
    font-size: 1.3rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .strafe small {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--tinte-leise);
  }
  .karten {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.35rem;
  }
  .strafe-gruppe {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .leeren {
    min-height: 2.75rem;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--tisch);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
  }
  .karte {
    display: grid;
    place-content: center;
    min-height: 3rem;
    padding: 0.2rem;
    border: 1px solid transparent;
    border-radius: 0.8rem;
    background: var(--glas);
    color: inherit;
    font: inherit;
    line-height: 1.1;
  }
  .karte span {
    font-weight: 800;
  }
  .karte small {
    font-size: 0.68rem;
    color: var(--tinte-leise);
    overflow-wrap: anywhere;
  }
  .karte:active {
    transform: scale(0.95);
  }
  .weiter {
    min-height: 3.25rem;
    border: 0;
    border-radius: 999px;
    background: var(--akzent);
    color: #fff;
    font: inherit;
    font-size: 1.05rem;
    font-weight: 700;
  }

  /* Ranglisten (Stand und Endstand) als Karte */
  ol {
    margin: 0;
    padding: 0.25rem 1rem;
    border-radius: 1.375rem;
    background: var(--karte);
    list-style: none;
  }
  ol li {
    display: grid;
    grid-template-columns: 2rem minmax(0, 1fr) auto auto;
    align-items: baseline;
    gap: 0.6rem;
    padding: 0.6rem 0;
  }
  ol li + li {
    border-top: 1px solid var(--linie);
  }
  .platz {
    color: var(--tinte-leise);
  }
  ol .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .phase {
    font-size: 0.85rem;
    color: var(--tinte-leise);
  }
  .punkte {
    min-width: 2.5rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .vorn,
  .sieg {
    color: var(--akzent-schrift);
  }
  .vorn .name,
  .sieg .name,
  .vorn .platz,
  .sieg .platz {
    color: inherit;
    font-weight: 800;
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
  .hinweis-text {
    margin: 0;
    font-size: 0.9rem;
    color: var(--hinweis-schrift);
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
  .g {
    display: block;
    font-weight: 800;
    color: var(--tinte-leise);
  }
  td.ja .g {
    color: var(--akzent-schrift);
  }
  .pk {
    display: block;
    font-size: 0.85rem;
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
