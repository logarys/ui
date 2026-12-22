<script lang="ts">
  import { recentRange, type LogLevel, type LogSearchParams } from '#lib/entities/log-entry.ts';
  import type { PipelineConfig } from '#lib/entities/pipeline-config.ts';

  let { onSearch, pipelines = [], disabled = false }: {
    onSearch: (filters: LogSearchParams) => Promise<void> | void;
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
    await search();
  }
</script>

<form class="card filters" onsubmit={(event) => { event.preventDefault(); void search(); }}>
  <input class="input" aria-label="Message or RSQL" maxlength="4096" bind:value={query} placeholder="Search message or source" disabled={disabled} />

  <select class="input" aria-label="Pipeline" bind:value={pipelineId} disabled={disabled}>
    <option value="">All pipelines</option>
    {#each pipelines as pipeline (pipeline.id ?? pipeline.name)}
      {#if pipeline.id}
        <option value={pipeline.id}>{pipeline.name}</option>
      {/if}
    {/each}
  </select>

  <select class="input" aria-label="Level" bind:value={level} disabled={disabled}>
    <option value="">All levels</option>
    <option value="trace">Trace</option>
    <option value="debug">Debug</option>
    <option value="info">Info</option>
    <option value="warning">Warning</option>
    <option value="error">Error</option>
    <option value="critical">Critical</option>
  </select>

  <select class="input" aria-label="Event time" bind:value={hours} disabled={disabled}>
    <option value={1}>Last hour</option>
    <option value={24}>Last 24 hours</option>
    <option value={168}>Last 7 days</option>
    <option value={720}>Last 30 days</option>
    <option value={0}>All time</option>
    <option value={-1}>Custom range</option>
  </select>

  <input class="input" aria-label="Page size" required type="number" min="1" max="1000" bind:value={limit} disabled={disabled} />

  <button class="btn" type="submit" disabled={disabled}>Search</button>
  <button class="btn secondary" type="button" onclick={() => void reset()} disabled={disabled}>Reset</button>
  {#if hours < 0}
    <div class="range">
      <label>From (local time)
        <input class="input" type="datetime-local" bind:value={from} required disabled={disabled} />
      </label>
      <label>Until (exclusive)
        <input class="input" type="datetime-local" bind:value={to} required disabled={disabled} />
      </label>
    </div>
  {/if}
</form>

<style>
  .filters {
    display: grid;
    grid-template-columns: minmax(180px, 2fr) minmax(120px, 1fr) 120px 155px 90px auto auto;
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

  @media (max-width: 1280px) {
    .filters {
      grid-template-columns: 1fr;
    }
  }
</style>
