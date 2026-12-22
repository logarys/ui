<script lang="ts">
  import { french } from './result-labels';
  import { recentRange, type LogLevel, type LogSearchParams } from '#lib/entities/log-entry.ts';
  import type { PipelineConfig } from '#lib/entities/pipeline-config.ts';

  let { onSearch, onReset, pipelines = [], disabled = false }: {
    onSearch: (filters: LogSearchParams) => Promise<void> | void;
    onReset: () => void;
    pipelines?: PipelineConfig[];
    disabled?: boolean;
  } = $props();

  let query = $state('');
  let pipelineId = $state('');
  let level = $state<LogLevel | ''>('');
  let limit = $state(100);
  let hours = $state(24);
  let from = $state('');
  let to = $state('');

  async function search(): Promise<void> {
    await onSearch({
      query: query.trim() || undefined,
      pipelineId: pipelineId || undefined,
      ...(hours < 0
        ? { from: new Date(from).toISOString(), to: new Date(to).toISOString() }
        : recentRange(hours)),
      level,
      limit
    });
  }

  async function reset(): Promise<void> {
    query = '';
    pipelineId = '';
    level = '';
    limit = 100;
    hours = 24;
    from = '';
    to = '';
    onReset();
    await search();
  }
</script>

<form class="card filters" onsubmit={(event) => { event.preventDefault(); void search(); }}>
  <input class="input" aria-label={french ? 'Message ou RSQL' : 'Message or RSQL'}
    maxlength="4096" bind:value={query}
    placeholder={french ? 'Rechercher un message ou une source' : 'Search message or source'} disabled={disabled} />

  <select class="input" aria-label="Pipeline" bind:value={pipelineId} disabled={disabled}>
    <option value="">{french ? 'Pipelines (tous)' : 'All pipelines'}</option>
    {#each pipelines as pipeline (pipeline.id ?? pipeline.name)}
      {#if pipeline.id}
        <option value={pipeline.id}>{pipeline.name}</option>
      {/if}
    {/each}
  </select>

  <select class="input" aria-label={french ? 'Niveau' : 'Level'} bind:value={level} disabled={disabled}>
    <option value="">{french ? 'Tous les niveaux' : 'All levels'}</option>
    <option value="trace">Trace</option>
    <option value="debug">Debug</option>
    <option value="info">Info</option>
    <option value="warning">Warning</option>
    <option value="error">Error</option>
    <option value="critical">Critical</option>
  </select>

  <select class="input" aria-label={french ? 'Période' : 'Event time'} bind:value={hours} disabled={disabled}>
    <option value={1}>{french ? 'Dernière heure' : 'Last hour'}</option>
    <option value={24}>{french ? 'Dernières 24 h' : 'Last 24 hours'}</option>
    <option value={168}>{french ? '7 derniers jours' : 'Last 7 days'}</option>
    <option value={720}>{french ? '30 derniers jours' : 'Last 30 days'}</option>
    <option value={0}>{french ? 'Toute période' : 'All time'}</option>
    <option value={-1}>{french ? 'Personnalisée' : 'Custom range'}</option>
  </select>

  <input class="input" aria-label={french ? 'Résultats par page' : 'Page size'} required type="number" min="1" max="1000" bind:value={limit} disabled={disabled} />

  <button class="btn" type="submit" disabled={disabled}>{french ? 'Rechercher' : 'Search'}</button>
  <button class="btn secondary" type="button" onclick={() => void reset()} disabled={disabled}>{french ? 'Réinitialiser' : 'Reset'}</button>
  {#if hours < 0}
    <div class="range">
      <label>{french ? 'Début (heure locale)' : 'From (local time)'}
        <input class="input" type="datetime-local" bind:value={from} required disabled={disabled} />
      </label>
      <label>{french ? 'Fin (exclue)' : 'Until (exclusive)'}
        <input class="input" type="datetime-local" bind:value={to} required disabled={disabled} />
      </label>
    </div>
  {/if}
</form>

<style>
  .filters {
    display: grid;
    grid-template-columns: minmax(180px, 2fr) minmax(160px, 1fr) 160px 165px 90px auto auto;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .range {
    display: flex;
    flex-wrap: wrap;
    grid-column: 1 / -1;
    gap: 0.75rem;
  }

  .secondary {
    background: var(--color-panel-light);
    color: var(--color-text);
  }

  button:disabled,
  input:disabled,
  select:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media (max-width: 1460px) {
    .filters {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .filters > input:first-child {
      grid-column: span 2;
    }
  }

  @media (max-width: 1040px) {
    .filters {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
    }

    .filters > * {
      min-width: 0;
      font-size: 0.875rem;
      padding-inline: 0.4rem;
    }
  }
</style>
