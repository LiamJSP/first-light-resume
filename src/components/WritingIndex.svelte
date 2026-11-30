<script lang="ts">
  import { onMount } from 'svelte';
  import styles from './WritingIndex.module.css';

  type Entry = {
    id: string;
    title: string;
    description: string;
    publishDate: string;
    readTime: string;
    topic: string;
  };

  let { entries }: { entries: Entry[] } = $props();
  const filterId = $props.id();
  let ready = $state(false);
  let topics = $derived([...new Set(entries.map((entry) => entry.topic))].sort());
  let topic = $state('All');
  let order = $state('newest');
  let shown = $derived(
    entries
      .filter((entry) => topic === 'All' || entry.topic === topic)
      .slice()
      .sort((a, b) => {
        if (order === 'title') return a.title.localeCompare(b.title);
        const direction = order === 'oldest' ? 1 : -1;
        return (new Date(a.publishDate).valueOf() - new Date(b.publishDate).valueOf()) * direction;
      })
  );

  onMount(() => {
    ready = true;
  });

  const formatDate = (value: string) => new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(value));
</script>

<div class={styles.controls} role="group" aria-label="Writing filters">
  <div>
    <label for="{filterId}-topic">Topic</label>
    <select id="{filterId}-topic" bind:value={topic} disabled={!ready}>
      <option>All</option>
      {#each topics as item}<option>{item}</option>{/each}
    </select>
  </div>
  <div>
    <label for="{filterId}-sort">Sort</label>
    <select id="{filterId}-sort" bind:value={order} disabled={!ready}>
      <option value="newest">Newest first</option>
      <option value="oldest">Oldest first</option>
      <option value="title">Title A–Z</option>
    </select>
  </div>
</div>

<ol class="posts" aria-live="polite">
  {#each shown as entry}
    <li class="post-row">
      <h3><a href={`/writing/${entry.id}/`}>{entry.title}</a></h3>
      <p>{entry.description}</p>
      <time datetime={entry.publishDate}>{formatDate(entry.publishDate)} · {entry.readTime}</time>
    </li>
  {/each}
</ol>

<p class={styles.count}>{shown.length} {shown.length === 1 ? 'note' : 'notes'} shown</p>
