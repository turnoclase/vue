import { expect, test } from '@playwright/test'

const origenFirestore = 'http://127.0.0.1:8080/v1'
const documentos = `${origenFirestore}/projects/turnoclase-eu/databases/(default)/documents`

test('el profesor crea un aula y atiende a un alumno contra el emulador', async ({ page, request }) => {
  const contador = await request.patch(`${documentos}/total/aulas`, {
    data: { fields: { contador: { integerValue: '0' } } },
  })
  expect(contador.ok()).toBeTruthy()

  await page.addInitScript(() => localStorage.setItem('profesorUid', 'uid-produccion'))
  await page.goto('/')
  const botonCodigo = page.locator('button').filter({ hasText: /^[A-Z0-9]{5}$/ }).first()
  await expect(botonCodigo).toBeVisible({ timeout: 30_000 })
  const codigo = (await botonCodigo.textContent())?.trim() ?? ''
  expect(codigo).toMatch(/^[A-Z0-9]{5}$/)

  const uid = await page.evaluate(() => localStorage.getItem('emulador:profesorUid'))
  expect(uid).not.toBeNull()
  expect(uid).not.toBe('uid-produccion')
  expect(await page.evaluate(() => localStorage.getItem('profesorUid'))).toBe('uid-produccion')
  await page.reload()
  expect(await page.evaluate(() => localStorage.getItem('emulador:profesorUid'))).toBe(uid)
  let rutaAula = ''
  await expect.poll(async () => {
    const respuesta = await request.get(`${documentos}/profesores/${uid}/aulas`)
    const datos = await respuesta.json()
    const aula = datos.documents?.find((documento: any) => documento.fields?.codigo?.stringValue === codigo)
    rutaAula = aula?.name ?? ''
    return rutaAula
  }).not.toBe('')

  const alumno = await request.patch(`${documentos}/alumnos/e2e-alumno`, {
    data: { fields: { nombre: { stringValue: 'Ana' } } },
  })
  expect(alumno.ok()).toBeTruthy()
  const posicion = await request.post(`${origenFirestore}/${rutaAula}/cola`, {
    data: {
      fields: {
        alumno: { stringValue: 'e2e-alumno' },
        timestamp: { timestampValue: new Date().toISOString() },
      },
    },
  })
  expect(posicion.ok()).toBeTruthy()

  await expect(page.locator('.nombre-alumno')).toHaveText('Ana', { timeout: 30_000 })
  await expect(page.getByRole('button', { name: '1', exact: true }).first()).toBeVisible()
  await page.getByTestId('boton-siguiente').click()

  await expect(page.locator('.nombre-alumno')).toHaveText('', { timeout: 30_000 })
  await expect(page.getByRole('button', { name: '0', exact: true }).first()).toBeVisible()
  await expect.poll(async () => {
    const respuesta = await request.get(`${origenFirestore}/${rutaAula}/cola`)
    const datos = await respuesta.json()
    return datos.documents?.length ?? 0
  }).toBe(0)
})
