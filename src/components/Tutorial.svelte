<script lang="ts">
  import { go } from '../lib/app.svelte'
  import { LESSONS } from '../lib/tutorial'
  import Icon from './Icon.svelte'
  import Practice from './Practice.svelte'

  const KEY = 'trazo:tutorial'

  function read(): { at: string; done: string[] } {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
      if (v && typeof v.at === 'string') return { at: v.at, done: Array.isArray(v.done) ? v.done : [] }
    } catch {
      /* sin almacenamiento */
    }
    return { at: LESSONS[0].id, done: [] }
  }

  const saved = read()
  let at = $state(LESSONS.some((l) => l.id === saved.at) ? saved.at : LESSONS[0].id)
  let done = $state<string[]>(saved.done)
  let strip = $state<HTMLDivElement | null>(null)

  const index = $derived(LESSONS.findIndex((l) => l.id === at))
  const lesson = $derived(LESSONS[index])

  $effect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ at, done }))
    } catch {
      /* sin almacenamiento */
    }
  })

  // La lección elegida siempre a la vista en la tira de arriba.
  $effect(() => {
    const id = at
    strip?.querySelector<HTMLElement>(`[data-lesson="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  })

  function open(i: number) {
    if (i < 0 || i >= LESSONS.length) return
    at = LESSONS[i].id
  }

  function next() {
    if (!done.includes(at)) done = [...done, at]
    open(index + 1)
  }
</script>

<div class="tutorial">
  <header>
    <button class="icon-btn" onclick={() => go({ name: 'estante' })} aria-label="Volver al estante"><Icon name="atras" /></button>
    <h1>Tutorial</h1>
    <span class="progress muted">{done.length} de {LESSONS.length} ♡</span>
  </header>

  <div class="strip" bind:this={strip} role="tablist" aria-label="Lecciones">
    {#each LESSONS as l, i (l.id)}
      <button class="lesson-chip" class:on={l.id === at} data-lesson={l.id} role="tab" aria-selected={l.id === at} onclick={() => open(i)}>
        <Icon name={l.icon} size={20} />
        <span>{l.title}</span>
        {#if done.includes(l.id)}<span class="check" aria-label="vista">✓</span>{/if}
      </button>
    {/each}
  </div>

  <div class="lesson" role="tabpanel" tabindex="-1" aria-label={lesson.title}>
    <div class="art" aria-hidden="true">
      <span class="badge"><Icon name={lesson.icon} size={56} stroke={1.6} /></span>
      <span class="num">{index + 1}/{LESSONS.length}</span>
    </div>

    <section class="how">
      <h2>{lesson.title}</h2>
      <p class="intro">{lesson.intro}</p>
      <ol>
        {#each lesson.steps as s, i (i)}
          <li>{s}</li>
        {/each}
      </ol>
      {#if lesson.tips?.length}
        <div class="tips">
          {#each lesson.tips as t, i (i)}
            <p>💡 {t}</p>
          {/each}
        </div>
      {/if}
      <p class="task"><strong>Reto:</strong> {lesson.task}</p>
      <div class="nav">
        <button class="btn" onclick={() => open(index - 1)} disabled={index === 0}><Icon name="izquierda" size={18} /> Anterior</button>
        {#if index < LESSONS.length - 1}
          <button class="btn primary" onclick={next}>Siguiente <Icon name="derecha" size={18} /></button>
        {:else}
          <button
            class="btn primary"
            onclick={() => {
              if (!done.includes(at)) done = [...done, at]
              go({ name: 'estante' })
            }}>¡Listo! ♡</button
          >
        {/if}
      </div>
    </section>

    <div class="try">
      {#key lesson.id}
        <Practice {lesson} />
      {/key}
    </div>
  </div>
</div>

<style>
  .tutorial {
    height: 100dvh;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: calc(12px + var(--safe-top)) clamp(12px, 2.5vw, 28px) calc(12px + var(--safe-bottom));
    background: var(--bg);
    overflow: hidden;
  }

  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  h1 {
    flex: 1;
    margin: 0;
    font-size: clamp(22px, 3vw, 30px);
  }

  .progress {
    font-weight: 600;
  }

  .strip {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding: 2px 2px 8px;
    scrollbar-width: thin;
    scrollbar-color: var(--accent) transparent;
    touch-action: pan-x;
    flex-shrink: 0;
  }

  .lesson-chip {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 6px 14px;
    border: 1.5px solid var(--line);
    border-radius: 99px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .lesson-chip.on {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-text);
  }

  .check {
    color: var(--accent-strong);
    font-weight: 800;
  }

  .lesson {
    flex: 1;
    min-height: 0;
    display: grid;
    gap: 16px;
    grid-template-columns: 130px minmax(240px, 1fr) minmax(340px, 1.6fr);
    grid-template-areas: 'art how try';
  }

  .art {
    grid-area: art;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding-top: 6px;
  }

  .badge {
    display: grid;
    place-items: center;
    width: 112px;
    height: 112px;
    border-radius: 32px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    box-shadow: var(--shadow);
  }

  .num {
    font-weight: 700;
    color: var(--text-soft);
  }

  .how {
    grid-area: how;
    min-height: 0;
    overflow-y: auto;
    padding-right: 4px;
  }

  h2 {
    margin: 4px 0 4px;
    font-size: clamp(20px, 2.4vw, 26px);
  }

  .intro {
    margin: 0 0 12px;
    color: var(--text-soft);
  }

  ol {
    margin: 0 0 12px;
    padding-left: 22px;
    display: grid;
    gap: 8px;
    line-height: 1.45;
  }

  .tips p {
    margin: 0 0 8px;
    padding: 8px 12px;
    border-radius: var(--radius-sm);
    background: var(--surface);
    font-size: 0.95rem;
  }

  .task {
    margin: 12px 0;
    padding: 10px 14px;
    border-radius: var(--radius-sm);
    border: 1.5px dashed var(--accent);
  }

  .nav {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    padding-bottom: 6px;
  }

  .try {
    grid-area: try;
    min-height: 0;
  }

  /* Tableta parada o pantalla mediana: el ícono y la explicación arriba, la práctica abajo. */
  @media (max-width: 1000px) {
    .tutorial {
      height: auto;
      min-height: 100dvh;
      overflow: visible;
    }

    .lesson {
      grid-template-columns: 96px 1fr;
      grid-template-areas:
        'art how'
        'try try';
    }

    .badge {
      width: 84px;
      height: 84px;
      border-radius: 24px;
    }

    .how {
      overflow: visible;
    }

    .try {
      height: max(440px, 62dvh);
    }
  }

  @media (max-width: 560px) {
    .lesson {
      grid-template-columns: 1fr;
      grid-template-areas:
        'art'
        'how'
        'try';
    }

    .art {
      flex-direction: row;
      justify-content: center;
    }
  }
</style>
