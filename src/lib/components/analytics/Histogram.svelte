<script lang="ts">
  import { levelColor, formatCount } from '#lib/entities/analytics.ts';
  import { histogram, type HistogramRow } from './histogram.ts';

  let { rows, from, to, intervalMinutes, hiddenLevels, onHiddenChange }: {
    rows: HistogramRow[];
    from: string;
    to: string;
    intervalMinutes: number;
    hiddenLevels: string[];
    onHiddenChange: (next: string[]) => void;
  } = $props();

  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const timestamp = new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23', timeZoneName: 'short'
  });
  const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

  let start = $derived(Date.parse(from));
  let end = $derived(Date.parse(to));
  let step = $derived(intervalMinutes * 60_000);
  let size = $derived(Math.ceil((end - start) / step));
  let chart = $derived(histogram(rows, size, hiddenLevels));
  let shown = $derived(chart.buckets.reduce((sum, item) => sum + item.total, 0));
  let width = $state(0);
  let stride = $derived(Math.max(1, Math.ceil(size * 78 / Math.max(1, width))));
  let ticks = $derived(Array.from({ length: Math.max(1, Math.floor(size / stride)) }, (_, i) => i * stride));
  let selected = $state(0);
  let inspecting = $state(false);
  let index = $derived(Math.min(size - 1, selected));
  let center = $derived((index + .5) / size * width);
  let current = $derived(chart.buckets[index]);
  let range = $derived(timestamp.formatRange(start + index * step, Math.min(start + (index + 1) * step, end)));
  let summary = $derived([range, formatCount(current.total) + ' messages',
    ...chart.visible.map(level => level + ' ' + formatCount(current.counts.get(level) ?? 0))].join(', '));

  function toggle(level: string) {
    onHiddenChange(hiddenLevels.includes(level)
      ? hiddenLevels.filter(item => item !== level)
      : [...hiddenLevels, level]);
  }

  function hover(event: PointerEvent & { currentTarget: HTMLInputElement }) {
    const rect = event.currentTarget.getBoundingClientRect();
    selected = Math.min(size - 1, Math.max(0, Math.floor((event.clientX - rect.left) * size / rect.width)));
    inspecting = true;
  }
</script>

<div class="histogram">
  {#if chart.visible.length}
    <div class="plot">
      <div class="scale" aria-hidden="true">
        {#each chart.ticks as tick (tick)}
          <span>{compact.format(tick)}</span>
        {/each}
      </div>
      <div class="graph" bind:clientWidth={width}>
        <div class="guides" aria-hidden="true">
          {#each chart.ticks as tick (tick)}<span></span>{/each}
        </div>
        <div class="bars" aria-hidden="true">
          {#each chart.buckets as bucket, i (i)}
            <div class={['column', { active: inspecting && i === index }]}>
              <div class="stack" style:height={bucket.total / chart.maximum * 100 + '%'}>
                {#each chart.visible as level (level)}
                  {#if bucket.counts.has(level)}
                    <span style:flex-grow={bucket.counts.get(level)} style:background={levelColor(level)}></span>
                  {/if}
                {/each}
              </div>
            </div>
          {/each}
        </div>

        <!-- A single keyboard stop, with native arrow, Home and End navigation. -->
        <input type="range" min="0" max={size - 1} value={index} aria-label="Inspect time interval"
          aria-valuetext={summary}
          onpointermove={hover}
          onpointerdown={(event) => {
            // Use the full bar width, independent of the browser's native thumb size.
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            hover(event);
          }}
          onpointerleave={(event) => { if (event.pointerType === 'mouse') inspecting = false; }}
          onfocus={() => inspecting = true} onblur={() => inspecting = false}
          onkeydown={(event) => { if (event.key === 'Escape') inspecting = false; }}
          oninput={(event) => { selected = event.currentTarget.valueAsNumber; inspecting = true; }} />

        {#if inspecting}
          <div class="tooltip" aria-hidden="true"
            style:left={center < width / 2 ? 'min(' + (center + 12) + 'px, 100% - var(--tip-width))' : undefined}
            style:right={center >= width / 2 ? 'min(' + (width - center + 12) + 'px, 100% - var(--tip-width))' : undefined}>
            <div class="muted">{range}</div>
            <strong>{formatCount(current.total)} messages</strong>
            {#each chart.visible as level (level)}
              {#if current.counts.has(level)}
                <div class="row">
                  <i style:background={levelColor(level)}></i>
                  <span>{level}</span>
                  <b>{formatCount(current.counts.get(level) ?? 0)}</b>
                </div>
              {/if}
            {/each}
          </div>
        {/if}

        <div class="times" aria-hidden="true">
          {#each [...ticks, size] as i (i)}
            <span style:left={i / size * 100 + '%'}>
              {#if end - start >= 86_400_000}<time>{date.format(Math.min(start + i * step, end))}</time>{/if}
              {#if step * stride < 86_400_000 || end - start < 86_400_000}<time>{time.format(Math.min(start + i * step, end))}</time>{/if}
            </span>
          {/each}
        </div>
      </div>
    </div>
  {:else}
    <p class="muted">All levels are hidden. Select a level to show its messages.</p>
  {/if}

  <div class="legend" role="group" aria-label="Visible log levels">
    {#each chart.levels as level (level)}
      <button type="button" aria-pressed={!hiddenLevels.includes(level)} onclick={() => toggle(level)}>
        <i style:background={levelColor(level)}></i>
        <span>{level}</span>
        <b>{formatCount(chart.totals.get(level) ?? 0)}</b>
      </button>
    {/each}
    {#if hiddenLevels.length}
      <button type="button" class="reset" onclick={() => onHiddenChange([])}>Show all</button>
    {/if}
  </div>
  <div class="muted note" aria-live="polite">
    {#if hiddenLevels.length}
      {formatCount(shown)} visible messages · Hidden levels only affect this chart.
    {:else}
      Select a level to hide it. Hover or use the arrow keys to inspect an interval.
    {/if}
  </div>
</div>

<style>
  .histogram { font-size: .79rem; font-variant-numeric: tabular-nums; }
  .note { margin-top: .9rem; }
  .plot { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .75rem; margin: 1.3rem 0 2.8rem; }
  .scale, .guides { display: flex; flex-direction: column-reverse; justify-content: space-between; }
  .scale, .times { color: var(--color-muted); font-size: .75rem; text-align: right; }
  .scale span { line-height: 0; }
  .graph { position: relative; height: 236px; }
  .guides, .bars, input { position: absolute; inset: 0; }
  .guides span { border-top: 1px dashed var(--color-border); opacity: .7; }
  .guides span:first-child { border-top-style: solid; opacity: 1; }
  .bars { display: flex; }
  .column { flex: 1; min-width: 0; display: flex; align-items: flex-end; justify-content: center; }
  .column.active { background: #94a3b822; }
  .stack { width: 78%; max-width: 80px; display: flex; flex-direction: column-reverse; overflow: hidden; border-radius: 3px 3px 0 0; }
  input { width: 100%; height: 100%; margin: 0; opacity: 0; cursor: crosshair; }
  .graph:has(input:focus-visible) { outline: 2px solid var(--color-primary); outline-offset: 3px; }
  .times { position: absolute; inset: calc(100% + .5rem) 0 auto; }
  .times span { position: absolute; transform: translateX(-50%); display: grid; white-space: nowrap; text-align: center; }
  .times span:first-child { transform: none; text-align: left; }
  .times span:last-child { transform: translateX(-100%); text-align: right; }
  .tooltip {
    --tip-width: min(100%, 15rem);
    position: absolute; z-index: 1; top: .25rem; width: var(--tip-width); pointer-events: none;
    padding: .8rem; background: #020617f5; border: 1px solid var(--color-border); border-radius: var(--radius-md);
    box-shadow: 0 .4rem 1rem #02061766;
  }
  .tooltip strong { display: block; margin: .25rem 0 .5rem; }
  .row, button { display: flex; gap: .45rem; align-items: center; }
  .row { margin-top: .2rem; }
  .row span, button span { overflow-wrap: anywhere; }
  .row b { margin-left: auto; }
  i { width: .62rem; height: .62rem; flex-shrink: 0; border-radius: 3px; }
  .legend { display: flex; flex-wrap: wrap; gap: .45rem; }
  button {
    background: transparent; color: var(--color-text); border: 1px solid var(--color-border);
    border-radius: var(--radius-md); cursor: pointer; padding: .42rem .6rem; max-width: 100%;
  }
  button b { color: var(--color-muted); font-weight: 500; }
  button[aria-pressed='false'] span { color: var(--color-muted); text-decoration: line-through; }
  button[aria-pressed='false'] i { opacity: .3; }
  button:hover { background: var(--color-panel-light); }
  .reset { color: var(--color-primary); border-color: transparent; }
  p { min-height: 236px; display: grid; place-items: center; }
</style>
