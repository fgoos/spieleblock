<!-- Kreis in der Farbe eines Spielers, mit seinem Symbol oder dem Anfangsbuchstaben. -->
<script lang="ts">
  import { initiale, SPIELERFARBEN, type Spielerfarbe } from './spielerkartei'

  let { name, farbe, symbol }: { name: string; farbe: Spielerfarbe; symbol: string | null } = $props()
</script>

<span class="avatar" class:mit-symbol={symbol !== null} style:background={SPIELERFARBEN[farbe]} aria-hidden="true"
  >{symbol ?? initiale(name)}</span
>

<style>
  .avatar {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    color: #fff;
    font-size: 0.9rem;
    font-weight: 700;
    line-height: 1;
  }
  /* Emoji etwas größer, damit es im Kreis gut erkennbar ist */
  .mit-symbol {
    font-size: 1rem;
  }
</style>
