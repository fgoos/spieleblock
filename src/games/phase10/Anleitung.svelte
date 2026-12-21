<!-- Anleitung Phase 10 – in eigenen Worten, nicht aus der Verlagsanleitung übernommen. -->
<script lang="ts">
  import { KARTENPUNKTE, MAX_SPIELER, MIN_SPIELER, PHASEN } from './regeln'
</script>

<h3>Worum geht es?</h3>
<p>
  Ein Kartenspiel für {MIN_SPIELER} bis {MAX_SPIELER} Spieler. Jeder arbeitet sich durch zehn
  Phasen, also zehn Aufgaben, welche Karten er auslegen muss. Wer als Erster Phase 10 schafft,
  gewinnt.
</p>

<h3>Die zehn Phasen</h3>
<p>Drilling heißt drei gleiche Zahlen, Viererfolge vier Zahlen der Reihe nach (z. B. 3, 4, 5, 6).</p>
<table>
  <thead><tr><th class="zahl">Phase</th><th>Was ausgelegt wird</th></tr></thead>
  <tbody>
    {#each PHASEN as phase, i (i)}
      <tr><td class="zahl">{i + 1}</td><td>{phase}</td></tr>
    {/each}
  </tbody>
</table>

<h3>Nach jeder Runde</h3>
<ul>
  <li>Wer seine Phase in der Runde ausgelegt hat, macht in der nächsten Runde die nächste Phase. Sonst die gleiche noch einmal.</li>
  <li>Für jede Karte, die man am Ende der Runde noch auf der Hand hat, gibt es Strafpunkte. Wer zuerst alle Karten los ist, bekommt 0.</li>
</ul>
<table>
  <thead><tr><th>Karte auf der Hand</th><th class="zahl">Strafpunkte</th></tr></thead>
  <tbody>
    {#each KARTENPUNKTE as k (k.wert)}
      <tr><td>{k.karte}</td><td class="zahl">{k.wert}</td></tr>
    {/each}
  </tbody>
</table>
<p>
  Schaffen mehrere in derselben Runde Phase 10, gewinnt, wer weniger Strafpunkte hat. Ist auch das
  gleich, gibt es laut Anleitung ein Stechen um Phase 10.
</p>

<h3>So hilft dir die App</h3>
<ul>
  <li>Je Spieler steht da, an welcher Phase er gerade arbeitet.</li>
  <li>
    Am Rundenende „Geschafft?" antippen, wer seine Phase ausgelegt hat, und für jede Karte auf der
    Hand einmal auf den passenden Knopf tippen (z. B. zwei Mal „+5" und einmal „+25"). Dann „Runde
    abschließen".
  </li>
  <li>„Rückgängig" holt die letzte Runde zurück, um sie zu korrigieren.</li>
  <li>Ist die Partie vorbei, landet sie im Verlauf mit Bestenliste (wenige Strafpunkte sind besser).</li>
</ul>
