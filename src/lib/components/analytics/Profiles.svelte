<script lang="ts">
  import { onMount } from 'svelte';
  import { analyticsApi } from '#lib/container.ts';
  import { defaults, type AnalyticsProfile, type Settings } from '#lib/entities/analytics.ts';
  import { toUiError } from '#lib/services/api/api-error.ts';

  let { settings, onLoad, disabled }: {
    settings: Settings;
    onLoad: (settings: Settings) => void;
    disabled: boolean;
  } = $props();

  let profiles = $state<AnalyticsProfile[]>([]);
  let current = $state('');
  let profile = $derived(profiles.find(item => item.id === current));
  let changed = $derived.by(() => {
    const saved = { ...defaults(), ...profile?.settings };
    return Object.keys({ ...saved, ...settings }).some(key => {
      const field = key as keyof Settings;
      return JSON.stringify(saved[field]) !== JSON.stringify(settings[field]);
    });
  });
  let busy = $state(true);
  let error = $state('');
  let dialog = $state<HTMLDialogElement>();
  let mode = $state<'new' | 'update' | 'delete'>('new');
  let name = $state('');

  onMount(loadProfiles);

  function loadProfiles() {
    busy = true;
    error = '';
    void analyticsApi.listProfiles().then(items => profiles = items)
      .catch(e => error = toUiError(e, 'Unable to load profiles').message)
      .finally(() => busy = false);
  }

  function choose(id: string) {
    current = id;
    onLoad({ ...defaults(), ...profile?.settings });
  }

  function open(action: typeof mode) {
    mode = action;
    name = action === 'new' ? '' : profile?.name ?? '';
    error = '';
    dialog?.showModal();
  }

  async function submit() {
    busy = true;
    error = '';
    try {
      if (mode === 'delete') {
        await analyticsApi.removeProfile(current);
        profiles = profiles.filter(item => item.id !== current);
        choose('');
      } else {
        const saved = await analyticsApi.saveProfile({ name: name.trim(), settings }, mode === 'update' ? current : undefined);
        profiles = [...profiles.filter(item => item.id !== saved.id), saved];
        current = saved.id;
      }
      dialog?.close();
    } catch (e) {
      error = toUiError(e, 'Unable to change analysis profile').message;
    } finally {
      busy = false;
    }
  }
</script>

<div class="profiles">
  <select class="input" aria-label="Analysis profile" value={current} disabled={busy}
    onchange={event => choose(event.currentTarget.value)}>
    <option value="">{!current && changed ? 'Unsaved analysis' : 'Default analysis'}</option>
    {#each profiles as item (item.id)}
      <option value={item.id}>{item.name}{item.id === current && changed ? ' *' : ''}</option>
    {/each}
  </select>
  {#if profile}
    <button type="button" class="btn" disabled={busy || disabled} onclick={() => open('update')}>Save</button>
  {/if}
  <button type="button" class={['btn', { secondary: !!profile }]} disabled={busy || disabled}
    onclick={() => open('new')}>{profile ? 'Save as' : 'Save profile'}</button>
  {#if profile}
    <button type="button" class="btn secondary" disabled={busy} onclick={() => open('delete')}>Delete</button>
  {/if}
  {#if changed}
    <button type="button" class="btn secondary" disabled={busy} onclick={() => choose(current)}>Reset</button>
  {/if}
  {#if error && !dialog?.open}
    <span role="alert">{error}</span>
    <button type="button" class="btn secondary" onclick={loadProfiles}>Retry</button>
  {/if}
</div>

<dialog bind:this={dialog} aria-labelledby="profile-title" oncancel={event => {
  if (busy) event.preventDefault();
  else error = '';
}}>
  <form onsubmit={event => { event.preventDefault(); void submit(); }}>
    <h3 id="profile-title">{mode === 'delete' ? 'Delete' : mode === 'update' ? 'Update' : 'Save'} analysis profile</h3>
    {#if mode === 'delete'}
      <p>Delete “{name}” from your account?</p>
    {:else}
      <label>Profile name
        <input class="input" bind:value={name} maxlength="80" required disabled={busy} />
      </label>
      <p class="muted">Saves your time range, filters, interval, visible levels, grouping and selected slices.</p>
    {/if}
    {#if error}<span role="alert">{error}</span>{/if}
    <div class="actions">
      <button type="button" class="btn secondary" disabled={busy} onclick={() => { error = ''; dialog?.close(); }}>Cancel</button>
      <button type="submit" class={['btn', { danger: mode === 'delete' }]} disabled={busy || !name.trim()}>
        {mode === 'delete' ? 'Delete profile' : 'Save profile'}
      </button>
    </div>
  </form>
</dialog>

<style>
  .profiles, .actions { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; max-width: 100%; }
  .profiles select { width: auto; min-width: 0; max-width: min(100%, 16rem); }
  .actions { justify-content: flex-end; margin-top: 1rem; }
  dialog {
    width: min(26rem, 92vw); border-radius: var(--radius-lg); padding: 1.5rem;
    color: var(--color-text); background: var(--color-panel); border: 1px solid var(--color-border);
  }
  dialog::backdrop { background: #020617aa; }
  h3 { margin: 0 0 1.25rem; }
  input { margin-top: .45rem; }
  p, [role='alert'] { font-size: .88rem; overflow-wrap: anywhere; }
  [role='alert'] { color: #fda4af; }
  .danger { background: #fb7185; }
</style>
