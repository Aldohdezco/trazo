import { expect, test, type Page } from '@playwright/test'

type Item = { id: string; type: string; points?: number[] }

function elements(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Item[]>((res) => {
        const req = indexedDB.open('trazo')
        req.onsuccess = () => {
          const tx = req.result.transaction('contents').objectStore('contents').getAll()
          tx.onsuccess = () => res(tx.result.flatMap((c: { elements: [] }) => c.elements))
        }
      }),
  )
}

async function newNote(page: Page) {
  await page.goto('./')
  await page.getByRole('button', { name: 'Nota rápida' }).click()
  await page.getByRole('button', { name: 'Lápices' }).click()
  return (await page.locator('.stage').boundingBox())!
}

test('una pausa a la mitad del trazo no lo corta', async ({ page }) => {
  const b = await newNote(page)
  const x = b.x + 100
  const y = b.y + 200
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) await page.mouse.move(x + i * 10, y)
  // Quieta un momento (antes aquí se volvía línea y dejaba de pintar)…
  await page.waitForTimeout(900)
  // …y sigue escribiendo hacia abajo.
  for (let i = 1; i <= 20; i++) await page.mouse.move(x + 200, y + i * 8)
  await page.mouse.up()
  await expect.poll(async () => (await elements(page)).length).toBe(1)
  const [el] = await elements(page)
  expect(el.type).toBe('stroke')
  const ys = el.points!.filter((_, i) => i % 3 === 1)
  expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(120)
})

test('quedarse quieta al final sigue enderezando la figura', async ({ page }) => {
  const b = await newNote(page)
  await page.mouse.move(b.x + 100, b.y + 200)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) await page.mouse.move(b.x + 100 + i * 10, b.y + 200)
  await page.waitForTimeout(900)
  await page.mouse.up()
  await expect.poll(async () => (await elements(page)).map((e) => e.type)).toEqual(['line'])
})

test('la mano apoyada no corta el trazo de un lápiz genérico', async ({ page }) => {
  const b = await newNote(page)
  await page.evaluate(
    async ({ x, y }) => {
      const target = document.querySelector('.stage canvas:last-of-type')!
      const fire = (type: string, id: number, px: number, py: number, w = 8) =>
        target.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: px, clientY: py, width: w, height: w, pressure: 0.5, bubbles: true, isPrimary: id === 1 }))
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
      fire('pointerdown', 1, x, y)
      for (let i = 1; i <= 15; i++) {
        fire('pointermove', 1, x + i * 6, y)
        await wait(25)
      }
      // La palma toca la pantalla mientras se escribe (primero chiquita, luego grande).
      fire('pointerdown', 2, x + 300, y + 150, 20)
      fire('pointermove', 2, x + 302, y + 152, 90)
      for (let i = 16; i <= 40; i++) {
        fire('pointermove', 1, x + i * 6, y + (i - 15) * 3)
        await wait(10)
      }
      fire('pointerup', 1, x + 240, y + 75)
      fire('pointerup', 2, x + 302, y + 152, 90)
    },
    { x: b.x + 100, y: b.y + 150 },
  )
  await expect.poll(async () => (await elements(page)).length).toBe(1)
  const [el] = await elements(page)
  expect(el.type).toBe('stroke')
  const xs = el.points!.filter((_, i) => i % 3 === 0)
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(200)
})

test('tutorial: lección, explicación y práctica con la herramienta', async ({ page }, info) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Tutorial' }).click()
  await expect(page.getByRole('heading', { name: 'Lápices', level: 2 })).toBeVisible()
  const stage = page.getByTestId('practica')
  const b = (await stage.boundingBox())!
  const undo = page.getByRole('button', { name: 'Deshacer' })
  await expect(undo).toBeDisabled()
  await page.mouse.move(b.x + 40, b.y + 60)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) await page.mouse.move(b.x + 40 + i * 8, b.y + 60 + Math.sin(i) * 15)
  await page.mouse.up()
  await expect(undo).toBeEnabled()
  await page.screenshot({ path: info.outputPath('1-lapices.png') })

  await page.getByRole('tab', { name: /Marcatextos mágico/ }).click()
  await expect(page.getByRole('heading', { name: 'Marcatextos mágico', level: 2 })).toBeVisible()
  const tools = page.getByRole('toolbar', { name: 'Herramientas' })
  await expect(tools.getByRole('button')).toHaveCount(2)
  await expect(page.getByRole('radio', { name: 'Contorno sin fondo', exact: true })).toBeVisible()
  await page.screenshot({ path: info.outputPath('2-marcatextos.png') })

  await page.getByRole('button', { name: /Siguiente/ }).click()
  await expect(page.getByRole('heading', { name: 'Borrador', level: 2 })).toBeVisible()
  await expect(page.getByText('1 de 11')).toBeVisible()
})

for (const kind of ['pen', 'touch'] as const) {
  test(`si se pierde el «levantar» del ${kind === 'pen' ? 'lápiz' : 'dedo o lápiz genérico'}, la hoja sigue dibujando`, async ({ page }) => {
    const b = await newNote(page)
    await page.evaluate(
      async ({ x, y, kind }) => {
        const target = document.querySelector('.stage canvas:last-of-type')!
        const fire = (type: string, id: number, px: number, py: number) =>
          target.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: kind, clientX: px, clientY: py, width: 4, height: 4, pressure: 0.5, bubbles: true, isPrimary: true }))
        const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
        // Primer trazo: nunca llega el pointerup (como cuando el lápiz se sale de la pantalla).
        fire('pointerdown', 11, x, y)
        for (let i = 1; i <= 15; i++) {
          fire('pointermove', 11, x + i * 8, y)
          await wait(15)
        }
        await wait(400)
        // Siguiente trazo, con otro número de puntero.
        fire('pointerdown', 12, x, y + 100)
        for (let i = 1; i <= 15; i++) {
          fire('pointermove', 12, x + i * 8, y + 100 + Math.sin(i) * 10)
          await wait(15)
        }
        fire('pointerup', 12, x + 120, y + 100)
      },
      { x: b.x + 100, y: b.y + 150, kind },
    )
    await expect.poll(async () => (await elements(page)).filter((e) => e.type === 'stroke').length).toBe(2)
  })
}
