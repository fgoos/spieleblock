<script lang="ts">
  import Einstellungen from './Einstellungen.svelte'
  import Start from './Start.svelte'
  import Verlauf from './Verlauf.svelte'
  import { findeSpiel } from './games'
  import SpielRahmen from './lib/SpielRahmen.svelte'
  import SpielerDialog from './lib/SpielerDialog.svelte'
  import { kartei } from './lib/spielerkartei.svelte'
  import UpdateHinweis from './lib/UpdateHinweis.svelte'
  import { verlauf } from './lib/verlauf.svelte'
  import { router } from './lib/router.svelte'

  // Unbekannte Spiel-Adressen landen im Startmenü.
  const spiel = $derived(
    router.route.seite === 'spiel' ? findeSpiel(router.route.spielId) : undefined,
  )
</script>

{#if spiel}
  <SpielRahmen titel={spiel.name} anleitung={spiel.anleitung}>
    <spiel.komponente />
  </SpielRahmen>
{:else if router.route.seite === 'einstellungen'}
  <SpielRahmen titel="Einstellungen">
    <Einstellungen />
  </SpielRahmen>
{:else}
  <Start />
{/if}

{#if kartei.offen}
  <SpielerDialog />
{/if}
{#if verlauf.offen}
  <Verlauf />
{/if}

<UpdateHinweis />
