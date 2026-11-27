<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import { app, toast } from '../lib/app.svelte'
  import { Engine, type ToolOptions } from '../lib/canvas/engine'
  import { LINE_HEIGHT, fontString, naturalWidth } from '../lib/canvas/text'
  import { detectStyle, textFromStrokes } from '../lib/handwriting'
  import { recognize, recognitionReady } from '../lib/recognize'
  import type { El, StrokeEl, TextEl } from '../lib/types'
  import type { Lesson } from '../lib/tutorial'
  import { uid } from '../lib/util'
  import Icon from './Icon.svelte'
  import StickerDrawer from './StickerDrawer.svelte'
  import Toolbar from './Toolbar.svelte'

  let { lesson }: { lesson: Lesson } = $props()

  const DEFAULT_OPTS: ToolOptions = {
    tool: 'pluma',
    color: '#2b2328',
    markerColor: '#ffd1dc',
    highlightColor: '#ffe7a3',
    highlighterSize: 22,
    highlighterMode: 'fondo',
    lastPen: 'pluma',
    magicFont: 'auto',
    sizes: { pluma: 4, fino: 2, lapiz: 3, crayon: 10, pincel: 12, caligrafia: 10, acuarela: 24, neon: 6, brillos: 10, marcador: 22 },
    eraserSize: 28,
    eraserMode: 'trazo',
    shape: 'corazon',
    shapeFill: null,
    shapeStrokeWidth: 3,
    lineWidth: 3,
    lineStart: 'nada',
    lineEnd: 'nada',
    lineDashed: false,
    font: 'nunito',
    textSize: 28,
  }

  // Los colores y grosores que ella ya usa en sus notas; la herramienta, la de la lección.
  function startOpts(): ToolOptions {
    let saved: Partial<ToolOptions> = {}
    try {
      saved = JSON.parse(localStorage.getItem('trazo:herramientas') ?? 'null') ?? {}
    } catch {
      /* sin almacenamiento */
    }
    return { ...DEFAULT_OPTS, ...saved, sizes: { ...DEFAULT_OPTS.sizes, ...saved.sizes }, tool: untrack(() => lesson.tool) }
  }

  let opts = $state<ToolOptions>(startOpts())
  let container = $state<HTMLDivElement>(null!)
  let engine: Engine | null = null

  let current: El[] = []
  let past = $state.raw<El[][]>([])
  let future = $state.raw<El[][]>([])
  let lastMerge: { key: string; time: number } | null = null
  let selection = $state<string[]>([])
  let made = $state<'resaltado' | 'figura' | 'linea' | null>(null)
  let toolBeforeTap: ToolOptions['tool'] | null = null
  let prevStyle = ''

  let editing = $state<{ el: TextEl; isNew: boolean } | null>(null)
  let textarea = $state<HTMLTextAreaElement | null>(null)
  let textBox = $state({ left: 0, top: 0, width: 0, zoom: 1 })
  let showStickers = $state(false)
  let converting = $state(false)
  let magicIds: string[] = []
  let magicTimer: ReturnType<typeof setTimeout> | undefined

  function commit(els: El[], merge?: string) {
    const now = Date.now()
    const joins = !!merge && lastMerge?.key === merge && now - lastMerge.time < 1500 && past.length > 0
    lastMerge = merge ? { key: merge, time: now } : null
    if (!joins) past = [...past.slice(-49), current]
    future = []
    current = els
    engine?.setElements(els)
  }

  function undo() {
    if (!past.length) return
    future = [current, ...future]
    current = past[past.length - 1]
    past = past.slice(0, -1)
    engine?.select([])
    engine?.setElements(current)
  }

  function redo() {
    if (!future.length) return
    past = [...past, current]
    current = future[0]
    future = future.slice(1)
    engine?.select([])
    engine?.setElements(current)
  }

  function seed() {
    current = lesson.seed?.() ?? []
    past = []
    future = []
    engine?.select([])
    engine?.setElements(current)
    if (!engine) return
    if (current.length && lesson.id !== 'mano') engine.fitContent(1)
    else engine.setView({ x: -20, y: -20, zoom: 1 })
  }

  function reset() {
    finishText()
    seed()
  }

  onMount(() => {
    engine = new Engine(container, { paper: 'cuadricula', color: '#fffdf9' }, $state.snapshot(opts) as ToolOptions, {
      commit: (els, merge) => commit(els, merge),
      pointerDown: () => {
        if (editing) finishText()
        if (magicIds.length) clearTimeout(magicTimer)
      },
      selection: (ids) => {
        selection = ids
        made = null
        if (!ids.length && toolBeforeTap && opts.tool === 'lazo') {
          opts.tool = toolBeforeTap
          toolBeforeTap = null
        }
      },
      made: (_ids, kind) => (made = kind),
      dropDot: () => {
        if (!past.length) return
        current = past[past.length - 1]
        past = past.slice(0, -1)
        engine?.setElements(current)
      },
      doubleTap: (hitId) => {
        if (opts.tool !== 'lazo') toolBeforeTap = opts.tool
        opts.tool = 'lazo'
        engine?.select([hitId])
      },
      view: () => {
        if (editing) positionTextBox()
      },
      editText: (el, isNew) => startText(el, isNew),
      undo,
      redo,
      magicStroke: (el) => {
        magicIds.push(el.id)
        clearTimeout(magicTimer)
        magicTimer = setTimeout(() => {
          const ids = magicIds
          magicIds = []
          void convert(ids)
        }, 1200)
      },
    })
    engine.soloLapiz = app.settings.soloLapiz
    seed()
  })

  onDestroy(() => {
    clearTimeout(magicTimer)
    engine?.destroy()
  })

  $effect(() => {
    engine?.setOptions($state.snapshot(opts) as ToolOptions)
  })

  $effect(() => {
    if (!engine) return
    engine.soloLapiz = app.settings.soloLapiz
    engine.features = {
      autoSelect: app.settings.autoSeleccion,
      doubleTap: app.settings.dobleToque,
      snapShapes: app.settings.figurasMagicas,
      fingerTaps: app.settings.gestosDedos,
    }
  })

  // Igual que en la nota: con lo recién hecho seleccionado, la barra de abajo lo cambia.
  $effect(() => {
    const key = JSON.stringify([
      opts.highlightColor,
      opts.highlighterSize,
      opts.highlighterMode,
      opts.color,
      opts.shape,
      opts.shapeFill,
      opts.shapeStrokeWidth,
      opts.lineWidth,
      opts.lineStart,
      opts.lineEnd,
      opts.lineDashed,
    ])
    const changed = prevStyle !== '' && key !== prevStyle
    prevStyle = key
    if (changed) untrack(restyleMade)
  })

  function restyleMade() {
    if (!made || !selection.length || !engine) return
    if (made === 'resaltado') {
      engine.restyleHighlight(opts.highlightColor, opts.highlighterSize, opts.highlighterMode)
      return
    }
    const ids = new Set(selection)
    const kind = made
    commit(
      current.map((el) => {
        if (!ids.has(el.id)) return el
        if (kind === 'figura' && el.type === 'shape') return { ...el, shape: opts.shape, stroke: opts.color, fill: opts.shapeFill, strokeWidth: opts.shapeStrokeWidth }
        if (kind === 'linea' && el.type === 'line') return { ...el, color: opts.color, width: opts.lineWidth, start: opts.lineStart, end: opts.lineEnd, dashed: opts.lineDashed }
        return el
      }),
      kind,
    )
  }

  function deleteSelection() {
    const ids = new Set(selection)
    engine?.select([])
    commit(current.filter((e) => !ids.has(e.id)))
  }

  // ---------- Texto ----------

  function positionTextBox() {
    if (!editing || !engine) return
    const [left, top] = engine.toScreen(editing.el.x, editing.el.y)
    textBox = { left, top, width: editing.el.w * engine.view.zoom, zoom: engine.view.zoom }
  }

  async function startText(el: TextEl, isNew: boolean) {
    if (editing) finishText()
    editing = { el: { ...el }, isNew }
    if (!isNew) engine?.setHidden([el.id])
    engine?.select([])
    positionTextBox()
    await tick()
    textarea?.focus()
    autoGrow()
  }

  function autoGrow() {
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = textarea.scrollHeight + 'px'
  }

  function finishText() {
    if (!editing) return
    const { el, isNew } = editing
    editing = null
    engine?.setHidden([])
    const text = el.text.replace(/\s+$/, '')
    if (!text.trim()) {
      if (!isNew) commit(current.filter((e) => e.id !== el.id))
      return
    }
    let done: TextEl = { ...el, text }
    if (isNew) done = { ...done, w: Math.min(done.w, Math.ceil(naturalWidth(done)) + 6) }
    commit(isNew ? [...current, done] : current.map((e) => (e.id === el.id ? done : e)))
  }

  // ---------- Lápiz mágico ----------

  async function convert(ids: string[]) {
    const idSet = new Set(ids)
    const strokes = current.filter((e) => idSet.has(e.id) && e.type === 'stroke') as StrokeEl[]
    if (!strokes.length) return
    if (!recognitionReady(app.settings.reconocimiento)) {
      toast('Para que tu letra se vuelva texto, pega la llave en Ajustes → Escritura mágica ✨', { label: 'Abrir ajustes', run: () => (app.settingsOpen = true) })
      return
    }
    converting = true
    try {
      const { text, style } = await recognize(strokes, $state.snapshot(app.settings.reconocimiento))
      if (!text) return toast('No logré leer eso. Intenta con letra un poquito más grande ♡')
      const font = opts.magicFont !== 'auto' ? opts.magicFont : app.settings.fuentesEstilo[style ?? detectStyle(strokes.length, text)]
      commit([...current.filter((e) => !idSet.has(e.id)), textFromStrokes(strokes, text, font)])
    } catch (err) {
      toast((err as Error).message)
    } finally {
      converting = false
    }
  }

  // ---------- Stickers ----------

  function insertSticker(s: { blobId: string; ratio: number }) {
    showStickers = false
    if (!engine) return
    const [vw] = engine.viewSize()
    const w = Math.min(vw * 0.35, 160)
    const h = w / s.ratio
    const [cx, cy] = engine.viewCenter()
    const jitter = () => (Math.random() - 0.5) * 60
    const el: El = { type: 'image', id: uid(), x: cx - w / 2 + jitter(), y: cy - h / 2 + jitter(), w, h, rotation: 0, blobId: s.blobId }
    commit([...current, el])
    opts.tool = 'lazo'
    engine.select([el.id])
  }
</script>

<div class="practice">
  <div class="bar">
    <span class="label">Practica aquí ✏️</span>
    {#if lesson.extra === 'stickers'}
      <button class="btn primary small-btn" onclick={() => (showStickers = true)}><Icon name="sticker" size={18} /> Elegir sticker</button>
    {/if}
    {#if selection.length}
      <button class="icon-btn" onclick={deleteSelection} aria-label="Borrar" title="Borrar lo seleccionado"><Icon name="basura" /></button>
    {/if}
    <span class="grow"></span>
    <button class="icon-btn" onclick={undo} disabled={!past.length} aria-label="Deshacer" title="Deshacer"><Icon name="deshacer" /></button>
    <button class="icon-btn" onclick={redo} disabled={!future.length} aria-label="Rehacer" title="Rehacer"><Icon name="rehacer" /></button>
    <button class="btn small-btn" onclick={reset} aria-label="Empezar de nuevo"><Icon name="restaurar" size={18} /> De nuevo</button>
  </div>

  <div class="stage" bind:this={container} data-testid="practica">
    {#if editing}
      {@const el = editing.el}
      <textarea
        bind:this={textarea}
        class="text-edit"
        value={el.text}
        oninput={(e) => {
          if (editing) editing.el = { ...editing.el, text: e.currentTarget.value }
          autoGrow()
        }}
        onblur={finishText}
        spellcheck="true"
        style="left:{textBox.left}px;top:{textBox.top}px;width:{textBox.width}px;font:{fontString(el, el.size * textBox.zoom)};line-height:{LINE_HEIGHT};color:{el.color};text-align:{el.align}"
        aria-label="Texto"
      ></textarea>
    {/if}
    {#if converting}
      <div class="busy" role="status">Leyendo tu letra… ✨</div>
    {/if}
  </div>

  <div class="tools">
    <Toolbar bind:opts only={lesson.tools} />
  </div>
</div>

{#if showStickers}
  <StickerDrawer onpick={insertSticker} onclose={() => (showStickers = false)} />
{/if}

<style>
  .practice {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    border-radius: 22px;
    background: var(--surface);
    box-shadow: var(--shadow, 0 6px 24px rgb(0 0 0 / 0.08));
    overflow: hidden;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line, rgb(0 0 0 / 0.06));
  }

  .label {
    font-weight: 700;
    margin-right: 6px;
  }

  .grow {
    flex: 1;
  }

  .small-btn {
    min-height: 36px;
    padding: 4px 12px;
    font-size: 0.9rem;
  }

  .stage {
    position: relative;
    flex: 1;
    min-height: 260px;
    overflow: hidden;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
  }

  .tools {
    display: flex;
    justify-content: center;
    padding: 8px;
    border-top: 1px solid var(--line, rgb(0 0 0 / 0.06));
    overflow-x: auto;
  }

  .text-edit {
    position: absolute;
    z-index: 3;
    margin: 0;
    padding: 0;
    border: none;
    outline: 2px dashed color-mix(in srgb, var(--accent) 70%, transparent);
    outline-offset: 6px;
    background: transparent;
    resize: none;
    overflow: hidden;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    -webkit-user-select: text;
    user-select: text;
  }

  .busy {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 6px 12px;
    border-radius: 99px;
    background: var(--accent-soft, #fde3ea);
    font-weight: 600;
  }
</style>
