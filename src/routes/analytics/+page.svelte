<script lang="ts">
  import { onMount } from 'svelte';
  import { analyticsApi, pipelineApi } from '#lib/container.ts';
  import {
    defaults, dimensions, formatCount, intervalLabel, intervals, periods, queryFor, toLocalInput,
    type AnalyticsQuery, type AnalyticsResult, type Settings
  } from '#lib/entities/analytics.ts';
  import { toUiError, type UiErrorMessage } from '#lib/services/api/api-error.ts';
  import ErrorMessage from '#lib/components/common/ErrorMessage.svelte';
  import Profiles from '#lib/components/analytics/Profiles.svelte';
  import Histogram from '#lib/components/analytics/Histogram.svelte';
  import Distribution from '#lib/components/analytics/Distribution.svelte';

  const levels = ['TRACE', 'DEBUG', 'INFO', 'NOTICE', 'WARN', 'WARNING', 'ERROR', 'CRITICAL', 'FATAL'];
  const date = new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  let names = $state(new Map<string, string>());
  let pipelineError = $state(false);
  let settings = $state<Settings>(defaults());
  let loading = $state(true);
  let error = $state<UiErrorMessage | null>(null);
  let result = $state<AnalyticsResult>();
  let query = $state<AnalyticsQuery>();
  let start = $state('');
  let end = $state('');
  let request = 0;
  let delay: ReturnType<typeof setTimeout>;
  let duration = $derived(query ? (Date.parse(query.to) - Date.parse(query.from)) / 60000 : 0);

  onMount(() => {
    void loadPipelines();
    void analyze();
    return () => { clearTimeout(delay); request++; };
  });

  async function loadPipelines() {
    try {
      const entries = await pipelineApi.list();
      names = new Map(entries.flatMap(item => item.id ? [[item.id, item.name ?? item.id]] : []));
      pipelineError = false;
    } catch {
      pipelineError = true;
    }
  }

  function load(next: Settings) {
    settings = next;
    start = next.from ? toLocalInput(next.from) : '';
    end = next.to ? toLocalInput(next.to) : '';
    void analyze();
  }

  function changePeriod(period: Settings['period']) {
    if (period === 'custom') {
      const range = query ?? queryFor(defaults());
      start = toLocalInput(range.from);
      end = toLocalInput(range.to);
    } else {
      delete settings.from;
      delete settings.to;
    }
    settings.period = period;
    void analyze();
  }

  function schedule() {
    clearTimeout(delay);
    request++;
    loading = true;
    delay = setTimeout(analyze, 500);
  }

  async function analyze() {
    clearTimeout(delay);
    const id = ++request;
    error = null;
    loading = true;
    try {
      if (settings.period === 'custom') {
        if (!start || !end) throw new Error('Enter both dates in local time.');
        settings.from = new Date(start).toISOString();
        settings.to = new Date(end).toISOString();
      }
      const next = queryFor(settings);
      if (settings.intervalMinutes !== next.intervalMinutes) settings.intervalMinutes = 0;
      const data = await analyticsApi.analyze(next);
      if (id !== request) return;
      query = next;
      result = data;
    } catch (e) {
      if (id !== request) return;
      result = undefined;
      error = toUiError(e, 'Unable to analyze logs');
    } finally {
      if (id === request) loading = false;
    }
  }
</script>

<svelte:head><title>Analytics · Logarys</title></svelte:head>

<section class="analytics">
  <header>
    <h2>Analytics</h2>
    <Profiles {settings} onLoad={load} disabled={loading || !!error} />
  </header>

  <form class="card" onsubmit={event => { event.preventDefault(); void analyze(); }}>
    <div class="range">
      <div class="periods" role="group" aria-label="Rolling period">
        {#each Object.keys(periods) as key (key)}
          <button type="button" aria-pressed={settings.period === key}
            onclick={() => changePeriod(key as keyof typeof periods)}>{key}</button>
        {/each}
        <button type="button" aria-pressed={settings.period === 'custom'} onclick={() => changePeriod('custom')}>Custom</button>
      </div>
      <button type="submit" class="btn secondary refresh">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 15 3M19 16a8 8 0 0 1-15-3" />
        </svg>
        Refresh
      </button>
    </div>

    {#if settings.period === 'custom'}
      <div class="dates">
        <label>From (local time)
          <input class="input" type="datetime-local" required bind:value={start} oninput={schedule} />
        </label>
        <label>Until (exclusive)
          <input class="input" type="datetime-local" required bind:value={end} oninput={schedule} />
        </label>
      </div>
    {/if}

    <div class="filters">
      <label>Pipeline
        <select class="input" value={settings.pipelineId}
          onchange={event => { settings.pipelineId = event.currentTarget.value; void analyze(); }}>
          <option value="">All pipelines</option>
          {#each names as [id, name] (id)}
            <option value={id}>{name}</option>
          {/each}
          {#if settings.pipelineId && !names.has(settings.pipelineId)}
            <option value={settings.pipelineId}>{settings.pipelineId}</option>
          {/if}
        </select>
      </label>
      <label>Level
        <select class="input" value={settings.level}
          onchange={event => { settings.level = event.currentTarget.value; void analyze(); }}>
          <option value="">All levels</option>
          {#each levels as level (level)}<option value={level}>{level}</option>{/each}
          {#if settings.level && !levels.includes(settings.level)}
            <option value={settings.level}>{settings.level}</option>
          {/if}
        </select>
      </label>
      <label>Search
        <input type="search" class="input" placeholder="Message or source" maxlength="4096"
          bind:value={settings.text} oninput={schedule} />
      </label>
      <label>RSQL filter
        <input type="search" class="input" placeholder="e.g. service==api" maxlength="4096"
          bind:value={settings.filter} oninput={schedule} />
      </label>
    </div>
    {#if pipelineError}
      <p role="alert">Pipeline list unavailable. <button class="btn secondary" type="button" onclick={loadPipelines}>Retry</button></p>
    {/if}
  </form>

  {#if error}
    <ErrorMessage {error} />
  {/if}
  <div class="summary" aria-live="polite">
    {#if loading}Updating analysis…
    {:else if result && query}
      <strong>{formatCount(result.total)} {result.total === 1 ? 'message' : 'messages'}</strong>
      <span>{date.formatRange(Date.parse(query.from), Date.parse(query.to))} · {date.resolvedOptions().timeZone}</span>
    {/if}
  </div>

  {#if query && result}
    <div class="charts" aria-busy={loading}>
      <section class="card">
        <header>
          <h3>Messages over time</h3>
          <select class="input" aria-label="Histogram interval" value={settings.intervalMinutes}
            onchange={event => { settings.intervalMinutes = Number(event.currentTarget.value); void analyze(); }}>
            <option value={0}>{settings.intervalMinutes === 0 ? 'Auto (' + intervalLabel(query.intervalMinutes) + ')' : 'Auto'}</option>
            {#each intervals as minutes (minutes)}
              {#if duration <= minutes * 180}<option value={minutes}>{intervalLabel(minutes)}</option>{/if}
            {/each}
          </select>
        </header>
        {#if result.total}
          <Histogram rows={result.histogram} from={query.from} to={query.to} intervalMinutes={query.intervalMinutes}
            hiddenLevels={settings.hiddenLevels} onHiddenChange={values => settings.hiddenLevels = values} />
        {:else}
          <p class="empty">No messages match this time range and these filters.</p>
        {/if}
      </section>
      <section class="card">
        <header>
          <h3>Distribution</h3>
          <label class="group">Group by
            <select class="input" value={settings.groupBy}
              onchange={event => {
                settings.groupBy = event.currentTarget.value as Settings['groupBy'];
                settings.selectedGroups = [];
                void analyze();
              }}>
              {#each Object.entries(dimensions) as [key, name] (key)}
                <option value={key}>{name}</option>
              {/each}
            </select>
          </label>
        </header>
        {#if result.total}
          <Distribution {result} groupBy={query.groupBy} {names} selection={settings.selectedGroups}
            onSelect={values => settings.selectedGroups = values} />
        {:else}
          <p class="empty">No groups to display.</p>
        {/if}
      </section>
    </div>
  {/if}
</section>

<style>
  .analytics { container-type: inline-size; }
  .analytics :global(.btn), .analytics :global(.input) { font-size: .875rem; padding: .55rem .75rem; min-height: 2.45rem; }
  .analytics :global(.btn:disabled) { opacity: .5; cursor: not-allowed; }
  .analytics :global(.btn.secondary:hover:not(:disabled)) { border-color: var(--color-muted); }
  header, .range, .summary { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
  h2, h3 { margin: 0; }
  h3 { font-size: 1.03rem; }
  form { margin: 1.15rem 0; }
  .filters, .dates { display: grid; grid-template-columns: 1fr .8fr 1.25fr 1.25fr; gap: .85rem; margin-top: .9rem; }
  .dates { grid-template-columns: repeat(2, 1fr); color-scheme: dark; }
  label { display: grid; gap: .35rem; min-width: 0; color: var(--color-muted); font-size: .8rem; }
  .input { min-width: 0; }
  .input::placeholder { color: #97a5b8; }
  .periods { display: flex; flex-wrap: wrap; padding: .2rem; background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-md); }
  .periods button { flex: 1; background: transparent; padding: .4rem .86rem; border: 0; border-radius: 5px; font-size: .86rem; color: var(--color-muted); cursor: pointer; font-weight: 600; }
  .periods button:hover { color: var(--color-text); }
  .periods button[aria-pressed='true'] { background: #38bdf823; color: var(--color-primary); }
  .refresh, .group { display: flex; align-items: center; gap: .55rem; white-space: nowrap; }
  .summary { margin: 1.25rem 0 .85rem; min-height: 1.5rem; color: var(--color-muted); font-size: .85rem; }
  .summary strong { font-size: 1rem; color: var(--color-text); }
  .charts { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1.55fr) minmax(22rem, 1fr); }
  .charts .card { min-width: 0; }
  .charts[aria-busy='true'] { opacity: .55; pointer-events: none; }
  .charts select { width: auto; font-size: .8rem; padding: .35rem .5rem; min-height: 2rem; }
  .empty { color: var(--color-muted); display: grid; place-items: center; min-height: 12rem; }
  @container (max-width: 870px) {
    .charts { grid-template-columns: minmax(0, 1fr); }
    .filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @container (max-width: 530px) {
    .periods { width: 100%; }
    .periods button { padding: .4rem .22rem; }
    .dates { grid-template-columns: minmax(0, 1fr); }
    .filters label:nth-child(n+3) { grid-column: 1 / -1; }
  }
</style>
