<!-- Kniffel Extreme: der gemeinsame Würfelblock mit 22 Kästchen und Zusatzwurf-Chips. -->
<script lang="ts">
  import Spiel from '../wurfblock/Spiel.svelte'
  import { spielKX } from './zustand.svelte'
</script>

<!-- Akzentfarbe des Spiels (Spalte am Zug); als Schrift ≥ 4,5 : 1 auf hellem Grund (Klicktest) -->
<Spiel zustand={spielKX} akzent="#8a3c7d" akzentHell="rgb(138 60 125 / 0.12)" />
