import { expect, test } from '@playwright/test'

// Verifica el modo oscuro de la app del alumno (fondo negro, texto claro en
// los paneles y el círculo con sus contenidos intactos).
test.describe('modo oscuro', () => {
  test.use({ colorScheme: 'dark' })

  async function luminancia(locator: any) {
    const color = await locator.evaluate((el) => getComputedStyle(el).color)
    const match = color.match(/(\d+(?:\.\d+)?)/g)?.map(Number) ?? []
    const [r, g, b] = [match[0] ?? 0, match[1] ?? 0, match[2] ?? 0]
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }

  test('fondo negro, paneles legibles y círculo intacto', async ({ page }) => {
    await page.goto('/')

    // Fondo negro de pantalla (modo dividido: panel visible)
    const pantalla = page.locator('.pantalla-completa')
    await expect(pantalla).toBeVisible()
    await expect(pantalla).toHaveCSS('background-color', 'rgb(0, 0, 0)')

    // Texto del panel izquierdo y la cabecera son claros (legibles)
    const panel = page.locator('.panel-izquierdo')
    await expect(panel).toBeVisible()
    const titulo = panel.locator('h5').first()
    await expect(titulo).toBeVisible()
    expect(await luminancia(titulo)).toBeGreaterThan(0.7)
    const cabecera = panel.locator('.historico-header')
    await expect(cabecera).toBeVisible()
    expect(await luminancia(cabecera.locator('h5').first())).toBeGreaterThan(0.7)

    // El círculo principal conserva su fondo gris y sus contenidos
    const circulo = page.locator('.circulo-principal')
    await expect(circulo).toBeVisible()
    await expect(circulo).toHaveCSS('background-color', 'rgb(223, 226, 230)')

    const inputs = circulo.locator('.input-circular')
    await expect(inputs.first()).toBeVisible()
    await expect(inputs.first()).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    // Las etiquetas del círculo tampoco cambian de color (gris oscuro)
    const etiqueta = circulo.locator('.etiqueta-campo').first()
    await expect(etiqueta).toBeVisible()
    await expect(etiqueta).toHaveCSS('color', 'rgb(51, 51, 51)')
  })
})
