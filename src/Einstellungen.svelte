<!--
  Einstellungen der Darstellung: hell/dunkel, Hauptfarbe und Textgröße. Wirken sofort, gelten für
  alle Spiele und nur auf diesem Gerät (lib/einstellungen.svelte.ts).
-->
<script lang="ts">
  import {
    FARBSCHEMA_NAME,
    FARBSCHEMATA,
    HAUPTFARBE_NAME,
    HAUPTFARBEN,
    TEXTGROESSE_NAME,
    TEXTGROESSE_PROZENT,
    TEXTGROESSEN,
  } from './lib/einstellungen'
  import { einstellungen } from './lib/einstellungen.svelte'
  import { dateiname, erstelleSicherung, fuehreZusammen, liesSicherung } from './lib/sicherung'
  import { kartei } from './lib/spielerkartei.svelte'
  import { verlauf } from './lib/verlauf.svelte'

  // Sichern & Wiederherstellen (AP16): Spielerliste + Verlauf als Datei; beim Einlesen zusammenführen.
  let meldung = $state('')
  let fehler = $state(false)
  let dateiwahl: HTMLInputElement

  const zeige = (text: string, istFehler = false) => {
    meldung = text
    fehler = istFehler
  }

  async function sichern() {
    const jetzt = new Date()
    const text = JSON.stringify(erstelleSicherung(kartei.spieler, verlauf.eintraege, jetzt))
    const datei = new File([text], dateiname(jetzt), { type: 'application/json' })
    // iPhone/Android: Teilen-Menü („In Dateien sichern", AirDrop, Mail); sonst Download
    if (navigator.canShare?.({ files: [datei] })) {
      try {
        await navigator.share({ files: [datei], title: 'Spieleblock-Sicherung' })
        zeige(`Sicherung erstellt (${datei.name}).`)
      } catch (e) {
        if ((e as Error).name !== 'AbortError') zeige('Teilen hat nicht geklappt. Bitte noch einmal versuchen.', true)
      }
      return
    }
    const adresse = URL.createObjectURL(datei)
    const link = document.createElement('a')
    link.href = adresse
    link.download = datei.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(adresse), 10_000)
    zeige(`Sicherung gespeichert (${datei.name}, meist im Ordner „Downloads").`)
  }

  async function einlesen() {
    const datei = dateiwahl.files?.[0]
    dateiwahl.value = ''
    if (!datei) return
    try {
      const neu = liesSicherung(await datei.text())
      const z = fuehreZusammen({ spieler: kartei.spieler, verlauf: verlauf.eintraege }, neu)
      kartei.uebernehme(z.spieler)
      verlauf.uebernehme(z.verlauf)
      zeige(
        z.neueSpieler + z.neuePartien === 0
          ? 'Nichts Neues: Alles aus der Sicherung war schon da.'
          : `Eingelesen: ${z.neueSpieler} neue Spieler, ${z.neuePartien} neue Partien.`,
      )
    } catch (e) {
      zeige((e as Error).message, true)
    }
  }
</script>

<div class="einstellungen">
  <fieldset>
    <legend>Hell oder dunkel</legend>
    <div class="wahl">
      {#each FARBSCHEMATA as schema (schema)}
        <label class="option">
          <input
            type="radio"
            name="farbschema"
            value={schema}
            checked={einstellungen.wert.farbschema === schema}
            onchange={() => einstellungen.setze({ farbschema: schema })}
          />
          <span class="muster schema-{schema}" aria-hidden="true"></span>
          <span class="name">{FARBSCHEMA_NAME[schema]}</span>
        </label>
      {/each}
    </div>
    <p class="erklaerung">„Wie Handy" wechselt mit dem Handy zwischen hell und dunkel.</p>
  </fieldset>

  <fieldset>
    <legend>Hauptfarbe</legend>
    <div class="wahl zwei">
      {#each HAUPTFARBEN as farbe (farbe)}
        <label class="option waagerecht">
          <input
            type="radio"
            name="hauptfarbe"
            value={farbe}
            checked={einstellungen.wert.hauptfarbe === farbe}
            onchange={() => einstellungen.setze({ hauptfarbe: farbe })}
          />
          <span class="farbe" data-hauptfarbe={farbe} aria-hidden="true"></span>
          <span class="name">{HAUPTFARBE_NAME[farbe]}</span>
        </label>
      {/each}
    </div>
    <p class="erklaerung">Für Titel, Knöpfe und Hervorhebungen. Die Farben der Spiele bleiben.</p>
  </fieldset>

  <fieldset>
    <legend>Textgröße</legend>
    <div class="wahl vier">
      {#each TEXTGROESSEN as groesse (groesse)}
        <label class="option">
          <input
            type="radio"
            name="textgroesse"
            value={groesse}
            checked={einstellungen.wert.textgroesse === groesse}
            onchange={() => einstellungen.setze({ textgroesse: groesse })}
          />
          <!-- in festen Pixeln, damit die drei „A" ihren Unterschied zeigen, egal was gewählt ist -->
          <span class="a" style:font-size="{(TEXTGROESSE_PROZENT[groesse] / 100) * 22}px" aria-hidden="true">A</span>
          <span class="name">{TEXTGROESSE_NAME[groesse]}</span>
        </label>
      {/each}
    </div>
    <p class="erklaerung">
      Alles wächst mit: Schrift, Kästchen und Knöpfe. Beim Kniffel-Block passen so bis zu
      {einstellungen.spaltenOhneWischen} Spieler nebeneinander, bei mehr wischt man seitlich.
    </p>
  </fieldset>

  <section class="spieler" aria-labelledby="spieler-legende">
    <h2 id="spieler-legende">Spieler</h2>
    <button class="spieler-knopf" onclick={() => (kartei.offen = true)}>
      Spieler verwalten <span class="anzahl">{kartei.spieler.length}</span>
    </button>
    <p class="erklaerung">Namen, Farben und Symbole der bekannten Spieler.</p>
  </section>

  <section class="sichern" aria-labelledby="sichern-titel">
    <h2 id="sichern-titel">Sichern</h2>
    <div class="knoepfe">
      <button class="sicherung-speichern" onclick={sichern}>Sicherung speichern</button>
      <button class="sicherung-einlesen" onclick={() => dateiwahl.click()}>Sicherung einlesen</button>
    </div>
    <input
      bind:this={dateiwahl}
      class="sr-only datei"
      type="file"
      accept="application/json,.json"
      tabindex="-1"
      aria-hidden="true"
      onchange={einlesen}
    />
    {#if meldung}<p class="meldung" class:fehler role="status">{meldung}</p>{/if}
    <p class="erklaerung">
      Spielerliste und Verlauf liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei, etwa in
      „Dateien" oder per AirDrop auf ein anderes Handy. Beim Einlesen wird zusammengeführt:
      Vorhandenes bleibt, Neues kommt dazu.
    </p>
  </section>

  <p class="fuss">Gilt sofort für alle Spiele, nur auf diesem Gerät.</p>
</div>

<style>
  .einstellungen {
    display: grid;
    gap: 1.6rem;
    padding: 1.25rem 0 calc(1.5rem + env(safe-area-inset-bottom));
  }
  fieldset {
    display: grid;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  /* wie die Abschnittstitel im Startmenü */
  legend {
    padding: 0 0 0 0.25rem;
    margin-bottom: 0.6rem;
    font-size: 1.25rem;
    font-weight: 600;
  }
  .wahl {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }
  .option {
    position: relative;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 0.4rem;
    min-height: 5.5rem;
    padding: 0.6rem 0.3rem;
    border: 2px solid transparent;
    border-radius: 1.1rem;
    background: var(--karte);
    text-align: center;
    cursor: pointer;
  }
  /* Der echte Radio-Knopf bleibt für Tastatur und Screenreader da, ist aber unsichtbar. */
  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  .option:has(input:checked) {
    border-color: var(--tisch);
    background: color-mix(in srgb, var(--tisch) 8%, var(--karte));
  }
  /* Häkchen oben rechts an der gewählten Option */
  .option:has(input:checked)::after {
    content: '✓';
    position: absolute;
    top: 0.35rem;
    right: 0.35rem;
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 50%;
    background: var(--tisch);
    color: var(--auf-tisch);
    font-size: 0.75rem;
    font-weight: 800;
    line-height: 1;
  }
  .option:has(input:focus-visible) {
    outline: 3px solid var(--tisch);
    outline-offset: 2px;
  }
  .option:active {
    transform: scale(0.97);
  }
  .name {
    font-weight: 600;
    line-height: 1.15;
  }
  .option:has(input:checked) .name {
    font-weight: 800;
  }

  /* Kleine Farbmuster: halb hell, halb dunkel für „Wie Handy" */
  .muster {
    width: 2.2rem;
    height: 2.2rem;
    border: 1px solid color-mix(in srgb, var(--tinte) 25%, transparent);
    border-radius: 50%;
  }
  .schema-hell {
    background: #f2f2f7;
  }
  .schema-dunkel {
    background: #000000;
  }
  .schema-system {
    background: linear-gradient(135deg, #f2f2f7 50%, #000000 50%);
  }

  /* Textgröße: vier nebeneinander, bei großer Schrift auf schmalem Handy zwei mal zwei */
  .wahl.vier {
    grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr));
  }

  /* Hauptfarbe: zwei mal zwei, Farbkreis links neben dem Namen */
  .wahl.zwei {
    grid-template-columns: repeat(2, 1fr);
  }
  .option.waagerecht {
    grid-auto-flow: column;
    justify-content: start;
    gap: 0.6rem;
    min-height: 3.5rem;
    padding-left: 0.8rem;
  }
  /* data-hauptfarbe am Muster setzt dort die Töne dieser Farbe (app.css) */
  .farbe {
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    background: var(--tisch-hell);
  }
  :global([data-schema='dunkel']) .farbe {
    background: var(--tisch-dunkel);
  }

  .a {
    display: grid;
    place-items: center;
    height: 2.2rem;
    font-weight: 800;
    line-height: 1;
  }

  .spieler,
  .sichern {
    display: grid;
    gap: 0.6rem;
  }
  .sichern h2,
  .spieler h2 {
    margin: 0 0 0 0.25rem;
    font-size: 1.25rem;
    font-weight: 600;
  }
  .spieler-knopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 3.25rem;
    padding: 0 1rem;
    border: 0;
    border-radius: 1.1rem;
    background: var(--karte);
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
    text-align: left;
  }
  .knoepfe {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: 0.5rem;
  }
  .knoepfe button {
    min-height: 3.25rem;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 1.1rem;
    background: var(--karte);
    color: var(--tisch);
    font: inherit;
    font-weight: 600;
  }
  .knoepfe button:active,
  .spieler-knopf:active {
    background: var(--glas);
  }
  .meldung {
    margin: 0 0.25rem;
    font-weight: 600;
  }
  .meldung.fehler {
    color: var(--hinweis-schrift);
  }
  .anzahl {
    color: var(--tinte-leise);
    font-weight: 500;
  }
  .erklaerung,
  .fuss {
    margin: 0 0.25rem;
    font-size: 0.9rem;
    color: var(--tinte-leise);
  }
  .fuss {
    text-align: center;
  }
</style>
