<!-- Anleitung Rundenliste – in eigenen Worten. Kein eigenes Spiel, sondern ein Block zum Mitschreiben. -->
<script lang="ts">
  import { MAX_RUNDEN } from './regeln'
</script>

<h3>Wofür ist die Rundenliste?</h3>
<p>
  Für jedes Spiel, bei dem nach jeder Runde Punkte aufgeschrieben werden, zum Beispiel Rommé,
  Skyjo oder Wizard. Die Regeln kennt ihr selbst, die Liste rechnet nur zusammen.
</p>

<h3>So schreibst du auf</h3>
<ol>
  <li>Namen eintragen und „Partie starten" tippen. Die erste Runde ist schon da.</li>
  <li>
    Ein Feld antippen und die Punkte eintippen. Mit ± werden sie negativ, etwa für Strafpunkte.
    Nach „Eintragen" springt die Liste zum nächsten leeren Feld der Runde.
  </li>
  <li>„Runde hinzufügen" legt die nächste Zeile an (höchstens {MAX_RUNDEN} Runden).</li>
  <li>
    Vertippt? Das Feld noch einmal antippen und den richtigen Wert eintragen oder es leeren. Dort
    lässt sich auch die ganze Runde löschen.
  </li>
  <li>Die Fahne beendet die Liste. Die Namen bleiben für die nächste Partie stehen.</li>
</ol>

<h3>So hilft dir die App</h3>
<ul>
  <li>Oben stehen die Summe und der Platz jedes Spielers. Leere Felder zählen 0.</li>
  <li>
    „Es gewinnt, wer …" stellt ein, ob die meisten oder die wenigsten Punkte vorn liegen (bei
    Skyjo gewinnt, wer am wenigsten hat).
  </li>
  <li>Alles wird sofort gespeichert und übersteht das Schließen der App.</li>
</ul>
