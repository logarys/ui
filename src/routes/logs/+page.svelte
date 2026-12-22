<script lang="ts">
  import { onMount } from 'svelte';
  import { logsApi, pipelineApi } from '#lib/container.ts';
  import { recentRange, type LogEntry, type LogSearchParams } from '#lib/entities/log-entry.ts';
  import type { PipelineConfig } from '#lib/entities/pipeline-config.ts';
  import LogFilters from '#lib/components/logs/LogFilters.svelte';
  import LogsTable from '#lib/components/logs/LogsTable.svelte';
  import ErrorMessage from '#lib/components/common/ErrorMessage.svelte';
  import { toUiError, type UiErrorMessage } from '#lib/services/api/api-error.ts';

  let logs = $state<LogEntry[]>([]);
  let pipelines = $state<PipelineConfig[]>([]);
  let loading = $state(true);
  let loadingPipelines = $state(true);
  let error = $state<UiErrorMessage | null>(null);
  let currentSearch = $state<LogSearchParams>({});
  let history = $state<LogSearchParams[]>([]);
  let nextCursor = $state<string | null>(null);

  onMount(() => {
    void loadPipelines();
    void searchLogs({ limit: 100, ...recentRange() });
  });

  async function loadPipelines(): Promise<void> {
    loadingPipelines = true;

    try {
      pipelines = await pipelineApi.list();
    } catch {
      pipelines = [];
    } finally {
      loadingPipelines = false;
    }
  }

  async function searchLogs(filters: LogSearchParams, pages: LogSearchParams[] = []): Promise<void> {
    loading = true;
    error = null;

    try {
      const result = await logsApi.search(filters);
      logs = result.items;
      nextCursor = result.nextCursor ?? null;
      history = pages;
      currentSearch = filters;
    } catch (e) {
      error = toUiError(e, 'Unable to load logs');
    } finally {
      loading = false;
    }
  }
</script>

<section>
  <header class="page-header">
    <div>
      <h2 class="page-title">Logs</h2>
      <p class="muted">Search logs by text, pipeline and level.</p>
    </div>
  </header>

  <LogFilters
    onSearch={searchLogs}
    {pipelines}
    disabled={loading || loadingPipelines}
  />

  {#if error}
    <ErrorMessage {error} />
  {/if}

  {#if loading}
    <div class="card muted">Loading logs...</div>
  {:else if !error}
    <nav aria-label="Log pages">
      <span class="muted" aria-live="polite">Page {history.length + 1} · {logs.length} results</span>
      <button type="button" class="btn" disabled={!history.length}
        onclick={() => void searchLogs(history[history.length - 1], history.slice(0, -1))}>
        Previous
      </button>
      <button type="button" class="btn" disabled={!nextCursor}
        onclick={() => void searchLogs({ ...currentSearch, cursor: nextCursor ?? undefined }, [...history, currentSearch])}>
        Next
      </button>
    </nav>
    <LogsTable {logs} />
  {/if}
</section>

<style>
  nav {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .page-header {
    margin-bottom: 1rem;
  }
</style>
