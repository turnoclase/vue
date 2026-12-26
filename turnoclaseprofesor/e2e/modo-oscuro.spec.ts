import { expect, test } from '@playwright/test'

// Verifica el modo oscuro de la app del profesor (fondo negro, texto claro en
// el panel izquierdo y el círculo amarillo con sus contenidos intactos).
test.describe('modo oscuro', () => {
  test.use({ colorScheme: 'dark' })

  async function luminancia(locator: any) {
    const color = await locator.evaluate((el) => getComputedStyle(el).color)
    const match = color.match(/(\d+(?:\.\d+)?)/g)?.map(Number) ?? []
    const [r, g, b] = [match[0] ?? 0, match[1] ?? 0, match[2] ?? 0]
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }

  test('fondo negro, panel legible y círculo amarillo intacto', async ({ page }) => {
    await page.goto('/')

    // Fondo negro de la pantalla (modo dividido: panel visible)
    const pantalla = page.locator('.pantalla-completa')
    await expect(pantalla).toBeVisible()
    await expect(pantalla).toHaveCSS('background-color', 'rgb(0, 0, 0)')

    // Texto claro del panel izquierdo (cabecera)
    const panel = page.locator('.panel-izquierdo')
    await expect(panel).toBeVisible()
    const titulo = panel.locator('h5').first()
    await expect(titulo).toBeVisible()
    expect(await luminancia(titulo)).toBeGreaterThan(0.7)

    // Círculo amarillo conserva su fondo y su contenido
    const circulo = page.locator('.circulo-principal')
    await expect(circulo).toBeVisible()
    await expect(circulo).toHaveCSS('background-color', 'rgb(254, 197, 46)')
    const icono = circulo.locator('.icono-fondo')
    await expect(icono).toBeVisible()
  })
})
