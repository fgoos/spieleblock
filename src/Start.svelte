<script lang="ts">
  import { APP } from './app-info'
  import { SPIELE } from './games'
  import { EINSTELLUNGEN_LINK, spielLink } from './lib/route'
  import { versionText } from './lib/version'
</script>

<main class="seite start">
  <header>
    <div>
      <h1>{APP.name}</h1>
      <p>Gewürfelt wird am Tisch, gerechnet wird hier.</p>
    </div>
    <a class="zahnrad" href={EINSTELLUNGEN_LINK} aria-label="Einstellungen">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <mask id="zahnrad-loch">
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="12" r="3.2" fill="black" />
        </mask>
        <g fill="currentColor" mask="url(#zahnrad-loch)">
          {#each [0, 45, 90, 135] as winkel (winkel)}
            <rect x="10" y="1.5" width="4" height="21" rx="1.2" transform="rotate({winkel} 12 12)" />
          {/each}
          <circle cx="12" cy="12" r="7.6" />
        </g>
      </svg>
    </a>
  </header>

  <nav aria-label="Spiele">
    {#each SPIELE as spiel (spiel.id)}
      <a class="kachel" href={spielLink(spiel.id)} style:--akzent={spiel.akzent}>
        <span class="name">{spiel.name}</span>
        <span class="untertitel">{spiel.untertitel}</span>
        {#if spiel.zustand?.status}
          <span class="status">{spiel.zustand.status}</span>
        {/if}
      </a>
    {/each}
  </nav>

  <footer>Version {versionText}</footer>
</main>

<style>
  .start {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    min-height: 100dvh;
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    padding-top: calc(1.5rem + env(safe-area-inset-top));
  }
  .zahnrad {
    flex: none;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin-right: -0.4rem;
    border-radius: 50%;
    color: var(--tinte-leise);
  }
  .zahnrad:active {
    background: var(--linie);
  }
  .zahnrad svg {
    width: 1.6rem;
    height: 1.6rem;
  }
  h1 {
    margin: 0;
    font-size: 2rem;
    color: var(--tisch);
  }
  header p {
    margin: 0.25rem 0 0;
    color: var(--tinte-leise);
  }
  nav {
    display: grid;
    gap: 0.75rem;
  }
  .kachel {
    position: relative;
    display: grid;
    gap: 0.2rem;
    padding: 1.1rem 1.1rem 1.1rem 1.6rem;
    border: 1px solid var(--linie);
    border-radius: 1rem;
    background: var(--karte);
    color: inherit;
    text-decoration: none;
    overflow: hidden;
  }
  .kachel::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 0.5rem;
    background: var(--akzent);
  }
  .kachel:active {
    transform: scale(0.98);
  }
  .name {
    font-size: 1.25rem;
    font-weight: 700;
  }
  .untertitel {
    color: var(--tinte-leise);
  }
  /* Läuft eine Partie, steht das auf der Kachel; Antippen setzt sie fort. */
  .status {
    margin-top: 0.35rem;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--tisch);
  }
  .status::before {
    content: '● ';
    color: #3f9a5a;
  }
  footer {
    margin-top: auto;
    padding-bottom: calc(1rem + env(safe-area-inset-bottom));
    font-size: 0.8rem;
    color: var(--tinte-leise);
    text-align: center;
  }
</style>
