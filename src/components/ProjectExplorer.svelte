<script lang="ts">
  import { onMount, tick } from 'svelte';
  import styles from './ProjectExplorer.module.css';

  export type Project = {
    id: string;
    title: string;
    summary: string;
    role: string;
    roleFocus?: string;
    years?: string;
    problem: string;
    stack: string[];
    results: { label: string; value: string }[];
    links: { label: string; url: string }[];
  };

  let { projects }: { projects: Project[] } = $props();
  const filterId = $props.id();
  let ready = $state(false);
  let roles = $derived([...new Set(projects.map((project) => project.role))].sort());
  let technologies = $derived([...new Set(projects.flatMap((project) => project.stack))].sort());
  let role = $state('All');
  let technology = $state('All');
  let selectedId = $state('');
  let visibleProjects = $derived(projects.filter((project) =>
    (role === 'All' || project.role === role)
    && (technology === 'All' || project.stack.includes(technology))
  ));
  let activeId = $derived(
    visibleProjects.some((project) => project.id === selectedId)
      ? selectedId
      : (visibleProjects[0]?.id ?? '')
  );

  onMount(() => {
    ready = true;
  });

  async function choose(index: number, focus = false) {
    if (!visibleProjects.length) return;
    const next = (index + visibleProjects.length) % visibleProjects.length;
    const id = visibleProjects[next].id;
    selectedId = id;
    if (focus) {
      await tick();
      document.getElementById(`project-tab-${id}`)?.focus();
    }
  }

  function onKeydown(event: KeyboardEvent, index: number) {
    const next: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: visibleProjects.length - 1
    };
    if (event.key in next) {
      event.preventDefault();
      choose(next[event.key], true);
    }
  }
</script>

{#snippet columns(project: Project)}
  <span class={styles.projectName}>
    <strong>{project.title}</strong>
    {#if project.roleFocus}<small>{project.roleFocus}</small>{/if}
  </span>
  <span>{project.role}</span>
  <span>{project.years ?? '—'}</span>
{/snippet}

{#snippet projectDetails(project: Project)}
  <h3>{project.title}</h3>
  <p class={styles.summary}>{project.summary}</p>
  <p>{project.problem}</p>
  {#if project.results.length}
    <dl class={styles.results}>
      {#each project.results as result}
        <div><dt>{result.label}</dt><dd>{result.value}</dd></div>
      {/each}
    </dl>
  {/if}
  <ul class={styles.tags} aria-label="Technology">
    {#each project.stack as item}<li>{item}</li>{/each}
  </ul>
  <div class="button-row">
    <a class="text-link" href={`/work/${project.id}/`}>Read case study<span class="visually-hidden"> · {project.title}</span></a>
    {#each project.links as link}
      <a class="button" href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<img src="/assets/ui/icons-24/external.svg" alt="" width="20" height="20" /></a>
    {/each}
  </div>
{/snippet}

<div class={styles.explorer}>
  <div class={styles.listPane}>
    <div class={styles.filters} role="group" aria-label="Filter projects">
      <div>
        <label for="{filterId}-role">Role</label>
        <select id="{filterId}-role" bind:value={role} disabled={!ready}>
          <option>All</option>
          {#each roles as item}<option>{item}</option>{/each}
        </select>
      </div>
      <div>
        <label for="{filterId}-stack">Stack</label>
        <select id="{filterId}-stack" bind:value={technology} disabled={!ready}>
          <option>All</option>
          {#each technologies as item}<option>{item}</option>{/each}
        </select>
      </div>
    </div>
    <div class={styles.columns} aria-hidden="true">
      <span>Name</span><span>Role</span><span>Years</span>
    </div>
    {#if ready}
      <div role="tablist" aria-label="Projects" aria-orientation="vertical" aria-describedby="project-list-hint">
        {#each visibleProjects as project, index}
          <button
            id={`project-tab-${project.id}`}
            class={styles.row}
            class:selected={activeId === project.id}
            type="button"
            role="tab"
            aria-selected={activeId === project.id}
            aria-controls={`project-panel-${project.id}`}
            tabindex={activeId === project.id ? 0 : -1}
            onclick={() => choose(index)}
            onkeydown={(event) => onKeydown(event, index)}
          >
            {@render columns(project)}
          </button>
        {:else}
          <p class={styles.empty}>No projects match both filters.</p>
        {/each}
      </div>
      <p id="project-list-hint" class={styles.hint}>{visibleProjects.length} shown · arrow keys move between projects.</p>
    {:else}
      <nav aria-label="Case studies">
        {#each projects as project}
          <a class={styles.row} href={`/work/${project.id}/`}>{@render columns(project)}</a>
        {/each}
      </nav>
    {/if}
  </div>

  <div class={styles.detailPane} aria-live="polite">
    {#each visibleProjects as project}
      {#if ready}
        <div
          id={`project-panel-${project.id}`}
          role="tabpanel"
          aria-labelledby={`project-tab-${project.id}`}
          hidden={activeId !== project.id}
          tabindex="0"
        >
          {@render projectDetails(project)}
        </div>
      {:else if activeId === project.id}
        {@render projectDetails(project)}
      {/if}
    {:else}
      <p>Choose a broader role or stack filter.</p>
    {/each}
  </div>
</div>
