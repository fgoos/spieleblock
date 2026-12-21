<!-- Kniffel: der gemeinsame Würfelblock mit dem Regelwerk von Kniffel. -->
<script lang="ts">
  import Spiel from '../wurfblock/Spiel.svelte'
  import { spielK } from './zustand.svelte'
</script>

<!-- Akzentfarbe des Spiels (Spalte am Zug); als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<Spiel zustand={spielK} akzent="#b5472f" akzentHell="rgb(181 71 47 / 0.12)" />
