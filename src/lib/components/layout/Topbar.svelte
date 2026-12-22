<script lang="ts">
  import { currentUser, logout } from '#lib/services/auth/auth.store.ts';

  import { authApi } from '#lib/container.ts';
  let logoutFailed = $state(false);
  async function signOut(): Promise<void> {
    try {
      await authApi.signOut();
      logout();
      window.location.replace('/login');
    } catch {
      logoutFailed = true;
    }
  }
</script>

<header class="topbar">
  <div>
    <strong>Log console</strong>
    <span>Realtime logs and pipeline management</span>
  </div>

  <div class="user-area">
    {#if $currentUser}
      <span>{$currentUser.name} · {$currentUser.isAdmin ? 'admin' : 'user'}</span>
      {#if logoutFailed}<span role="alert">Logout failed. Please retry.</span>{/if}
      <button class="btn secondary" type="button" onclick={signOut}>Logout</button>
    {/if}
  </div>
</header>

<style>
  .topbar {
    min-height: 64px;
    padding: .25rem 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-panel);
  }

  div {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  span {
    color: var(--color-muted);
    font-size: 0.9rem;
  }

  .user-area {
    align-items: flex-end;
  }

  .user-area .btn {
    padding: 0.45rem 0.75rem;
  }

  @media (max-width: 600px) {
    .topbar { padding: .5rem 1rem; }
    .topbar > div:first-child span { display: none; }
    .user-area { min-width: 0; overflow-wrap: anywhere; }
  }
</style>
