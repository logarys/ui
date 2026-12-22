<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { LogEntry } from '#lib/entities/log-entry.ts';
  import ColumnMenu from './ColumnMenu.svelte';
  import { buildLogTable, filterRows } from './log-columns';
  import { columnLabel, columnLabels, french } from './result-labels';

  let { logs, hidden, expanded = $bindable(), filters, children }: {
    logs: LogEntry[];
    hidden: Set<string>;
    expanded: boolean;
    filters: Map<string, string>;
    children: Snippet<[number]>;
  } = $props();

  const table = $derived(buildLogTable(logs));
  const labels = $derived(columnLabels(table.columns));
  const visible = $derived((expanded ? table.columns : table.initial).filter(id => !hidden.has(id)));
  const rows = $derived(filterRows(table.rows, filters));

  function setFilter(id: string, value: string) {
    if (value) filters.set(id, value);
    else filters.delete(id);
  }

  function label(id: string) {
    return labels.get(id) ?? id;
  }
</script>

{#snippet cell(id: string, value: string)}
  <td class={{ timestamp: id === 'timestamp', message: id === 'message', context: id === 'context' }}>
    {#if !value}
      <span class="muted">—</span>
    {:else if id === 'level'}
      <span class="level" data-level={value.toLowerCase()}>{value}</span>
    {:else if value.length > 140}
      <details>
        <summary>{value.slice(0, 100)}…</summary>
        <div class="full">{value}</div>
      </details>
    {:else}
      {value}
    {/if}
  </td>
{/snippet}

<div class="toolbar">
  <ColumnMenu label={columnLabel('context')} value={filters.get('context') ?? ''}
    onFilter={text => setFilter('context', text)} />
  <button type="button" class="btn secondary" disabled={visible.length === table.columns.length}
    onclick={() => { hidden.clear(); expanded = true; }}>
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16" />
    </svg>
    {french ? 'Montrer toutes les colonnes' : 'Show all columns'}
    {#if table.initial.length < table.columns.length && !expanded}
      (+{table.columns.length - visible.length})
    {/if}
  </button>
  {@render children(rows.length)}
</div>

{#if filters.size}
  <div class="filters">
    <span class="muted">{french ? 'Filtres sur cette page' : 'Filters on this page'}</span>
    {#each filters as [id, text] (id)}
      <button type="button" class="chip" onclick={() => filters.delete(id)}
        aria-label="{french ? 'Supprimer le filtre' : 'Remove filter'} {label(id)} · {text}">
        <span title={text}><strong>{label(id)}</strong> · {text}</span> ×
      </button>
    {/each}
  </div>
{/if}

<div class="card table-wrapper">
  {#if visible.length}
    <table aria-label={french ? 'Résultats des logs' : 'Log results'}>
      <thead>
        <tr>
          {#each visible as id (id)}
            <th scope="col">
              <ColumnMenu label={label(id)} value={filters.get(id) ?? ''}
                onFilter={text => setFilter(id, text)} onHide={() => hidden.add(id)} />
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row)}
          <tr>
            {#each visible as id (id)}
              {@render cell(id, row.get(id) ?? '')}
            {/each}
          </tr>
        {:else}
          <tr>
            <td colspan={visible.length} class="empty muted">
              {#if logs.length}
                {french ? 'Aucun résultat sur cette page pour ces filtres.' : 'No matches on this page.'}
              {:else}
                {french ? 'Aucun log trouvé.' : 'No log found.'}
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="empty muted">{french ? 'Toutes les colonnes sont masquées.' : 'All columns are hidden.'}</p>
  {/if}
</div>

<style>
  .toolbar, .filters, .chip, .btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
  }

  .toolbar, .filters {
    flex-wrap: wrap;
    margin-bottom: 0.75rem;
  }

  .btn {
    padding: 0.55rem 0.8rem;
    flex-wrap: wrap;
  }

  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  svg {
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
  }

  .chip {
    min-width: 0;
    max-width: 100%;
    padding: 0.3rem 0.65rem;
    color: var(--color-primary);
    background: var(--color-panel-light);
    border: 1px solid var(--color-border);
    border-radius: 999px;
    cursor: pointer;
  }

  .chip span {
    max-width: 24rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .table-wrapper {
    padding: 0;
  }

  th {
    padding: 0.4rem;
    background: #02061755;
  }

  td {
    min-width: 7.5rem;
    max-width: 28rem;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  tr:last-child td {
    border-bottom: 0;
  }

  tbody tr:hover {
    background: var(--color-panel-light);
  }

  td:has(.level) {
    min-width: 6rem;
  }

  .timestamp, .context {
    font: 0.8rem/1.5 monospace;
    color: var(--color-muted);
  }

  .timestamp {
    white-space: nowrap;
  }

  .message, .context {
    min-width: 16rem;
  }

  summary {
    cursor: pointer;
  }

  .full {
    margin-top: 0.5rem;
    max-height: 20rem;
    overflow: auto;
  }

  @media (max-width: 540px) {
    .toolbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }

    .toolbar :global(button) {
      justify-content: center;
    }
  }

  .empty {
    text-align: center;
    padding: 2rem;
  }

  .level {
    display: inline-block;
    min-width: 68px;
    text-align: center;
    padding: 0.2rem 0.45rem;
    border-radius: 999px;
    background: var(--color-panel-light);
    color: var(--color-muted);
    font-size: 0.8rem;
    text-transform: uppercase;
  }

  [data-level="info"] { color: var(--color-primary); }
  [data-level="warning"] { color: var(--color-warning); }
  [data-level="error"], [data-level="critical"] { color: var(--color-danger); }
</style>
