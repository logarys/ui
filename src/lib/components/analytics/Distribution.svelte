<script lang="ts">
  import { formatCount, pieSlices, type AnalyticsResult, type Settings } from '#lib/entities/analytics.ts';

  let { result, groupBy, names, selection, onSelect }: {
    result: AnalyticsResult;
    groupBy: Settings['groupBy'];
    names: Map<string, string>;
    selection: string[];
    onSelect: (keys: string[]) => void;
  } = $props();

  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
  function share(count: number) {
    return count > 0 && count / result.total < .001 ? '<0.1%' : percent.format(count / result.total);
  }

  function point(offset: number) {
    const angle = offset * Math.PI * 2 / result.total;
    return [98 * Math.sin(angle), -98 * Math.cos(angle)].join(' ');
  }

  let slices = $derived.by(() => {
    let end = 0;
    return pieSlices(result, groupBy, names).map(item => {
      const start = end;
      end += item.count;
      // Two arcs also describe a complete circle for single-group results.
      const path = 'M0 0 L' + point(start) + ' A98 98 0 0 1 ' + point(start + item.count / 2)
        + ' A98 98 0 0 1 ' + point(end) + ' Z';
      return { ...item, path, selected: selection.includes(item.key) };
    });
  });
  let selected = $derived(slices.filter(item => item.selected));
  let subtotal = $derived(selected.reduce((sum, item) => sum + item.count, 0));
  let missing = $derived(selection.length - selected.length);
  let hover = $state('');

  function toggle(key: string) {
    if (selection.includes(key)) onSelect(selection.filter(value => value !== key));
    else onSelect([...selected.map(item => item.key), key]);
  }
</script>

<div class="distribution">
  <svg viewBox="-104 -104 208 208" role="group" aria-label="Message distribution">
    {#each slices as item (item.key)}
      <path d={item.path} fill={item.color} role="button" tabindex="0"
        aria-label={item.label + ', ' + formatCount(item.count) + ' messages, ' + share(item.count)}
        aria-pressed={item.selected} class={{ dim: selection.length > 0 && !item.selected && hover !== item.key, active: hover === item.key }}
        onpointerenter={() => hover = item.key} onpointerleave={() => hover = ''}
        onfocus={() => hover = item.key} onblur={() => hover = ''}
        onclick={() => toggle(item.key)}
        onkeydown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggle(item.key);
          }
        }}>
        <title>{item.label} · {formatCount(item.count)} ({share(item.count)})</title>
      </path>
    {/each}
  </svg>

  <div class="legend" role="group" aria-label="Select groups">
    {#each slices as item (item.key)}
      <button type="button" aria-pressed={item.selected} class={{ active: hover === item.key }}
        onpointerenter={() => hover = item.key} onpointerleave={() => hover = ''}
        onclick={() => toggle(item.key)}>
        <i style:background={item.color}></i>
        <span title={item.label}>{item.label}</span>
        <b>{formatCount(item.count)}</b>
        <span class="share">{share(item.count)}</span>
      </button>
    {/each}
  </div>
</div>

<div class="selection" aria-live="polite">
  {#if selection.length}
    <span>Selected <strong>{formatCount(subtotal)} · {share(subtotal)}</strong></span>
    <button class="clear" type="button" onclick={() => onSelect([])}>Clear selection</button>
    {#if missing}
      <span>{missing} selected {missing === 1 ? 'group is' : 'groups are'} outside this breakdown.</span>
    {/if}
  {:else}
    Select slices to see their combined share.
  {/if}
</div>

<style>
  .distribution { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .75rem; margin-top: .75rem; }
  svg { display: block; width: min(100%, 12rem); flex: 0 1 auto; }
  path { cursor: pointer; stroke: var(--color-panel); stroke-width: 1.8; }
  path:only-child { stroke-width: 0; }
  path.dim { opacity: .3; }
  path.active, path:focus-visible { stroke: white; outline: none; }
  button { border: none; padding: 0; background: transparent; color: inherit; cursor: pointer; font-size: .83rem; }
  .legend { flex: 1 1 15rem; min-width: 0; font-variant-numeric: tabular-nums; }
  .legend button {
    display: grid; width: 100%; gap: .55rem; grid-template-columns: auto minmax(0, 1fr) auto 4rem;
    padding: .36rem .45rem; align-items: center; text-align: left; border-radius: .4rem;
  }
  .legend button.active, button:hover { background: var(--color-panel-light); }
  button[aria-pressed='true'] { background: #38bdf819; box-shadow: inset 0 0 0 1px #38bdf866; }
  .legend span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .legend i { width: .62rem; height: .62rem; border-radius: 3px; }
  .share { text-align: right; color: var(--color-muted); }
  .selection {
    margin-top: .7rem; display: flex; flex-wrap: wrap; gap: .5rem; justify-content: space-between;
    font-size: .8rem; color: var(--color-muted);
  }
  .selection strong { color: var(--color-text); margin-left: .25rem; }
  .clear { color: var(--color-primary); }
</style>
