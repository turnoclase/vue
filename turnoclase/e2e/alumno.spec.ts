import { expect, test } from '@playwright/test'

const firestore = 'http://127.0.0.1:8080/v1/projects/turnoclase-eu/databases/(default)/documents'

test('el alumno entra, se encola y muestra su turno contra el emulador', async ({ page, request }) => {
  const aulaUrl = `${firestore}/aulas/e2e-alumno`
  const respuestaAula = await request.patch(aulaUrl, {
    data: { fields: { codigo: { stringValue: 'ZZ999' }, espera: { integerValue: '0' } } },
  })
  expect(respuestaAula.ok()).toBeTruthy()

  await page.addInitScript(() => localStorage.setItem('codigoAula', 'PROD1'))
  await page.goto('/')
  await page.getByTestId('campo-aula').fill('ZZ999')
  await page.getByTestId('campo-nombre').fill('Ana')
  await page.getByTestId('boton-conectar').click()

  await expect(page.locator('.texto-turno')).toHaveText('¡Es tu turno!', { timeout: 30_000 })
  expect(await page.evaluate(() => localStorage.getItem('emulador:codigoAula'))).toBe('ZZ999')
  expect(await page.evaluate(() => localStorage.getItem('codigoAula'))).toBe('PROD1')
  await expect.poll(async () => {
    const respuesta = await request.get(`${aulaUrl}/cola`)
    const datos = await respuesta.json()
    return datos.documents?.length ?? 0
  }).toBe(1)

  const respuestaCola = await request.get(`${aulaUrl}/cola`)
  const cola = await respuestaCola.json()
  for (const documento of cola.documents ?? []) {
    await request.delete(`http://127.0.0.1:8080/v1/${documento.name}`)
  }
  await expect(page.locator('.texto-turno')).toHaveText('Pulsa ⟳ para pedir turno', { timeout: 30_000 })
})
