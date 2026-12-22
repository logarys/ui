<script lang="ts">
  import '#lib/styles/general.css';
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import AppShell from '#lib/components/layout/AppShell.svelte';
  import { currentUser } from '#lib/services/auth/auth.store.ts';

  let { children } = $props();
  let ready = $state(false);
  let isLoginRoute = $derived(page.url.pathname === '/login');

  import { usersApi } from '#lib/container.ts';
  let failed = $state(false);

  async function restore() {
    failed = false;
    try {
      currentUser.set(await usersApi.me());
      if (isLoginRoute) window.location.replace('/');
      else ready = true;
    } catch {
      if (isLoginRoute) ready = true;
      else failed = true;
    }
  }
  onMount(() => { void restore(); });
</script>

{#if failed}
  <main class="boot-screen"><button type="button" class="btn" onclick={restore}>Retry connection</button></main>
{:else if !browser || !ready}
  <main class="boot-screen">Loading...</main>
{:else if isLoginRoute}
  {@render children()}
{:else}
  <AppShell>
    {@render children()}
  </AppShell>
{/if}

<style>
  .boot-screen {
    min-height: 100vh;
    display: grid;
    place-items: center;
    color: var(--color-muted);
  }
</style>
