<!-- Anleitung Wizard – in eigenen Worten, nicht aus der Verlagsanleitung übernommen. -->
<script lang="ts">
  import { KARTEN, MAX_SPIELER, MIN_SPIELER, rundenzahl } from './regeln'
</script>

<h3>Worum geht es?</h3>
<p>
  Ein Stichspiel für {MIN_SPIELER} bis {MAX_SPIELER} Spieler. Es zählt nicht, möglichst viele
  Stiche zu holen, sondern vorher genau richtig anzusagen, wie viele man bekommt.
</p>

<h3>So läuft eine Runde</h3>
<ol>
  <li>
    In Runde 1 bekommt jeder 1 Karte, in Runde 2 zwei Karten und so weiter. Gespielt wird, bis alle
    {KARTEN} Karten verteilt sind: zu dritt {rundenzahl(3)} Runden, zu viert {rundenzahl(4)}, zu fünft
    {rundenzahl(5)}, zu sechst {rundenzahl(6)}.
  </li>
  <li>Nach dem Geben sagt jeder an, wie viele Stiche er bekommen wird.</li>
  <li>Dann wird gespielt. Am Ende der Runde zählt jeder seine Stiche.</li>
</ol>

<h3>Punkte</h3>
<ul>
  <li>Genau richtig angesagt: 20 Punkte und dazu 10 Punkte je Stich.</li>
  <li>Daneben: 10 Punkte Abzug je Stich, den man zu viel oder zu wenig hat.</li>
</ul>
<p>Beispiel: 2 angesagt, 2 bekommen = 40 Punkte. 1 angesagt, 3 bekommen = −20 Punkte.</p>

<h3>So hilft dir die App</h3>
<ul>
  <li>Sie zeigt Runde, Kartenzahl und wer gibt (reihum in der Reihenfolge der Namen).</li>
  <li>
    Ansagen mit Plus und Minus eintragen, bestätigen. Beim Stichezählen sind die Ansagen schon
    vorbelegt: Nur wer danebenlag, muss geändert werden. Zusammen müssen die Stiche die Kartenzahl
    ergeben, sonst geht es nicht weiter.
  </li>
  <li>Gesamtstand und Rundenübersicht rechnen mit; „Rückgängig" geht Schritt für Schritt zurück.</li>
  <li>Nach der letzten Runde landet die Partie im Verlauf mit Bestenliste.</li>
</ul>
