<script lang="ts">
  import styles from './Toolbox.module.css';

  type Entry = readonly [string, string];
  let { groups }: { groups: Record<string, readonly Entry[]> } = $props();
  let names = $derived(Object.keys(groups));
  let selected = $state(0);

  function onKeydown(event: KeyboardEvent, index: number) {
    const next: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: names.length - 1
    };
    if (event.key in next) {
      event.preventDefault();
      selected = (next[event.key] + names.length) % names.length;
      requestAnimationFrame(() => document.getElementById(`tool-tab-${selected}`)?.focus());
    }
  }
</script>

<div class={styles.toolbox}>
  <div class={styles.tabs} role="tablist" aria-label="Toolbox categories">
    {#each names as name, index}
      <button
        type="button"
        role="tab"
        id={`tool-tab-${index}`}
        aria-selected={selected === index}
        aria-controls={`tool-panel-${index}`}
        tabindex={selected === index ? 0 : -1}
        onclick={() => (selected = index)}
        onkeydown={(event) => onKeydown(event, index)}
      >{name}</button>
    {/each}
  </div>
  {#each names as name, index}
    <div
      class={styles.panel}
      role="tabpanel"
      id={`tool-panel-${index}`}
      aria-labelledby={`tool-tab-${index}`}
      hidden={selected !== index}
      tabindex="0"
    >
      <dl>
        {#each groups[name] as item}
          <div><dt>{item[0]}</dt><dd>{item[1]}</dd></div>
        {/each}
      </dl>
    </div>
  {/each}
</div>
