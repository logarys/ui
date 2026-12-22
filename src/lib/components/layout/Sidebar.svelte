<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { currentUser } from '#lib/services/auth/auth.store.ts';
</script>

<nav class="sidebar">
  <h1><img id="logo" src="/logo/logo.svg" alt="logarys"> <div>Logarys</div></h1>

  <a href={resolve('/')}>Dashboard</a>
  <a href={resolve('/logs')}>Logs</a>
  <a href={resolve('/analytics')} aria-current={page.url.pathname === '/analytics' ? 'page' : undefined}>Analytics</a>
  {#if $currentUser?.isAdmin}
    <a href={resolve('/pipelines')}>Pipelines</a>
    <a href={resolve('/admin/users')}>Users</a>
    <a href={resolve('/config')}>Config</a>
  {/if}
  <a href={resolve('/profile')}>Profile</a>
</nav>

<style>
  .sidebar {
    min-height: 100vh;
    padding: 1.25rem;
    background: #020617;
    border-right: 1px solid var(--color-border);
  }

  h1 {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    margin: 0 0 2rem;
    font-size: 1.4rem;

    div {
      margin: 0 25px;
    }
  }


  #logo {
    width: 2em;
    height: 2em;
  }

  a {
    display: block;
    padding: 0.75rem 0.9rem;
    border-radius: var(--radius-md);
    color: var(--color-muted);
  }

  a[aria-current] {
    background: var(--color-panel-light);
    color: var(--color-primary);
  }

  a:hover {
    background: var(--color-panel);
    color: var(--color-text);
  }

  @media (max-width: 900px) {
    .sidebar {
      min-height: auto;
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
    }

    h1 {
      display: none;
    }
  }
</style>
