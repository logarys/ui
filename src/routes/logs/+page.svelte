<script lang="ts">
  import { onMount } from 'svelte';
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { french } from '#lib/components/logs/result-labels.ts';
  import { logsApi, pipelineApi } from '#lib/container.ts';
  import { recentRange, type LogEntry, type LogSearchParams } from '#lib/entities/log-entry.ts';
  import type { PipelineConfig } from '#lib/entities/pipeline-config.ts';
  import LogFilters from '#lib/components/logs/LogFilters.svelte';
  import LogsTable from '#lib/components/logs/LogsTable.svelte';
  import ErrorMessage from '#lib/components/common/ErrorMessage.svelte';
  import { toUiError, type UiErrorMessage } from '#lib/services/api/api-error.ts';

  const filters = new SvelteMap<string, string>();
  const hidden = new SvelteSet<string>();
  let expanded = $state(false);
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

  async function searchLogs(params: LogSearchParams, pages: LogSearchParams[] = []): Promise<void> {
    loading = true;
    error = null;

    try {
      const result = await logsApi.search(params);
      logs = result.items;
      nextCursor = result.nextCursor ?? null;
      history = pages;
      currentSearch = params;
    } catch (e) {
      error = toUiError(e, 'Unable to load logs');
    } finally {
      loading = false;
    }
  }
</script>

<section lang={french ? 'fr' : 'en'}>
  <header class="page-header">
    <div>
      <h2 class="page-title">Logs</h2>
      <p class="muted">{french ? 'Rechercher par texte, pipeline et niveau.' : 'Search logs by text, pipeline and level.'}</p>
    </div>
  </header>

  <LogFilters
    onSearch={searchLogs}
    onReset={() => { filters.clear(); hidden.clear(); expanded = false; }}
    {pipelines}
    disabled={loading || loadingPipelines}
  />

  {#if error}
    <ErrorMessage {error} />
  {/if}

  {#if loading}
    <div class="card muted">{french ? 'Chargement des logs…' : 'Loading logs...'}</div>
  {:else if !error}
    <LogsTable {logs} {filters} {hidden} bind:expanded>
      {#snippet children(shown)}
        <nav aria-label={french ? 'Pages de logs' : 'Log pages'}>
          <span class="muted" aria-live="polite">
            Page {history.length + 1} · {shown}{filters.size ? ` / ${logs.length}` : ''} {french ? 'résultat' : 'result'}{logs.length === 1 ? '' : 's'}
          </span>
          <button type="button" class="btn" disabled={!history.length}
            onclick={() => void searchLogs(history[history.length - 1], history.slice(0, -1))}>
            {french ? 'Précédent' : 'Previous'}
          </button>
          <button type="button" class="btn" disabled={!nextCursor}
            onclick={() => void searchLogs({ ...currentSearch, cursor: nextCursor ?? undefined }, [...history, currentSearch])}>
            {french ? 'Suivant' : 'Next'}
          </button>
        </nav>
      {/snippet}
    </LogsTable>
  {/if}
</section>

<style>
  nav {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-left: auto;
  }

  @media (max-width: 540px) {
    nav {
      justify-content: center;
      margin-left: 0;
    }

    nav span {
      width: 100%;
      text-align: center;
    }
  }

  .btn {
    padding: 0.55rem 0.8rem;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .page-header {
    margin-bottom: 1rem;
  }
</style>
