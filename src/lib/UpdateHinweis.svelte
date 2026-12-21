<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte'

  // Registriert den Service Worker. Liegt eine neue Version bereit, fragt die App,
  // statt mitten in einer Partie still neu zu laden.
  const { needRefresh, updateServiceWorker } = useRegisterSW()
</script>

{#if $needRefresh}
  <div class="update" role="status">
    <span>Neue Version verfügbar.</span>
    <button class="haupt" onclick={() => updateServiceWorker(true)}>Neu laden</button>
    <button class="leise" onclick={() => needRefresh.set(false)}>Später</button>
  </div>
{/if}

<style>
  .update {
    position: fixed;
    left: 0.75rem;
    right: 0.75rem;
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 0.6rem 0.6rem 1.1rem;
    border-radius: 1.6rem;
    background: var(--tinte);
    color: var(--papier);
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.2);
    z-index: 10;
  }
  span {
    flex: 1;
  }
  button {
    min-height: 2.5rem;
    border: 0;
    border-radius: 999px;
    padding: 0.5rem 0.95rem;
    font: inherit;
    font-weight: 600;
  }
  .haupt {
    background: var(--papier);
    color: var(--tinte);
  }
  .leise {
    background: transparent;
    color: inherit;
  }
</style>
