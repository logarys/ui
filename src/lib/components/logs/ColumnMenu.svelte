<script lang="ts">
  import { french } from './result-labels';

  let { label, value, onFilter, onHide }: {
    label: string;
    value: string;
    onFilter: (text: string) => void;
    onHide?: () => void;
  } = $props();

  const id = $props.id();
  let trigger: HTMLButtonElement;
  let panel: HTMLDivElement;
  let input: HTMLInputElement;
  let draft = $state('');

  function onToggle() {
    // The close event can run after hiding the column has unmounted this menu.
    if (!panel?.matches(':popover-open')) return;
    draft = value;
    const rect = trigger.getBoundingClientRect();
    const left = Math.min(rect.left, window.innerWidth - panel.offsetWidth - 8);
    const below = rect.bottom + 6;
    const top = below + panel.offsetHeight < window.innerHeight
      ? below : rect.top - panel.offsetHeight - 6;
    panel.style.left = `${Math.max(8, left)}px`;
    panel.style.top = `${Math.max(8, top)}px`;
    input.focus({ preventScroll: true });
  }

  function apply(event: SubmitEvent) {
    event.preventDefault();
    panel.hidePopover();
    onFilter(draft.trim());
    trigger.focus({ preventScroll: true });
  }
</script>

<button type="button" bind:this={trigger} popovertarget={id} aria-haspopup="dialog"
  class={{ header: !!onHide, active: !!value, shortcut: !onHide }}>
  {#if !onHide || value}
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h18l-7 8v6l-4 2v-8z" /></svg>
  {/if}
  {#if onHide}
    <span title={label}>{label}</span>
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
  {:else}
    {french ? 'Filtrer sur le contexte' : 'Filter by context'}
  {/if}
</button>

<div {id} bind:this={panel} popover="auto" ontoggle={onToggle}
  role="dialog" aria-labelledby="{id}-title">
  <form onsubmit={apply}>
    <strong id="{id}-title">{label}</strong>
    <label>
      {french ? 'Filtrer le texte de cette page' : 'Filter text on this page'}
      <input class="input" type="search" bind:this={input} bind:value={draft}
        autocomplete="off" placeholder={french ? 'Contient…' : 'Contains…'} />
    </label>
    <div class="actions">
      {#if onHide}
        <button type="button" class="hide" onclick={() => { panel.hidePopover(); onHide?.(); }}>
          {french ? 'Cacher la colonne' : 'Hide column'}
        </button>
      {/if}
      <button class="btn" type="submit">{french ? 'Appliquer' : 'Apply'}</button>
    </div>
  </form>
</div>

<style>
  button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    color: inherit;
    background: none;
    border: 0;
    border-radius: var(--radius-md);
    padding: 0.45rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .header {
    width: 100%;
    justify-content: space-between;
  }

  .header span {
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .shortcut {
    background: var(--color-panel-light);
    border: 1px solid var(--color-border);
    padding: 0.55rem 0.8rem;
  }

  .active, .header:hover, .hide:hover, .shortcut:hover {
    color: var(--color-primary);
    background: var(--color-panel-light);
  }

  svg {
    width: 1rem;
    height: 1rem;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  [popover] {
    position: fixed;
    inset: auto;
    margin: 0;
    width: min(20rem, 100vw - 1rem);
    max-height: calc(100dvh - 1rem);
    padding: 1rem;
    background: var(--color-panel);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: 0 12px 32px #0006;
    font-size: 0.875rem;
    font-weight: 400;
    overflow-wrap: anywhere;
  }

  label {
    display: grid;
    gap: 0.4rem;
    color: var(--color-muted);
    margin: 0.85rem 0;
  }

  input:focus {
    outline: 2px solid var(--color-primary);
    outline-offset: 1px;
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
    flex-wrap: wrap;
  }

  .btn {
    background: var(--color-primary);
    color: #020617;
    padding: 0.5rem 0.8rem;
    margin-left: auto;
  }
</style>
