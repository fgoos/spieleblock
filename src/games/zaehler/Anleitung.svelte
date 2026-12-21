<!-- Anleitung Zähler – in eigenen Worten. Kein eigenes Spiel, sondern ein Werkzeug zum Mitzählen. -->
<script lang="ts">
  import { SCHRITTE } from './regeln'
</script>

<h3>Wofür ist der Zähler?</h3>
<p>
  Für jedes Spiel, bei dem Punkte zusammengezählt werden und es keinen eigenen Block in der App
  gibt: Kartenspiele, Brettspiele, Quizrunden. Die Regeln kennt ihr selbst, der Zähler rechnet
  nur mit.
</p>

<h3>So zählst du</h3>
<ol>
  <li>Namen eintragen und „Partie starten" tippen.</li>
  <li>
    Oben die Schrittweite wählen ({SCHRITTE.join(', ')}). Plus und Minus zählen dann jeweils so
    viel.
  </li>
  <li>Beim Spieler auf Plus oder Minus tippen. Unter 0 geht es auch, etwa für Strafpunkte.</li>
  <li>Vertippt? „Rückgängig" nimmt den letzten Schritt zurück, auch mehrmals hintereinander.</li>
  <li>Die Fahne beendet die Zählung. Die Namen bleiben für die nächste Runde stehen.</li>
</ol>

<h3>So hilft dir die App</h3>
<ul>
  <li>Unter jedem Namen steht der Platz; bei Gleichstand teilen sich Spieler den Platz.</li>
  <li>Alles wird sofort gespeichert und übersteht das Schließen der App.</li>
</ul>
