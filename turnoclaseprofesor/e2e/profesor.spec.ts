import { expect, test } from '@playwright/test'

const origenFirestore = 'http://127.0.0.1:8080/v1'
const documentos = `${origenFirestore}/projects/turnoclase-eu/databases/(default)/documents`

// La sesión del test (autenticada). Las reglas del emulador son una copia exacta
// de las de producción: rechazarían escrituras sin token de ID válido.
let tokenTest = ''
let uidTest = ''

async function sesionAutenticada(request: any) {
  const respuesta = await request.post(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=dummy',
    { data: { returnSecureToken: true } },
  )
  expect(respuesta.ok()).toBeTruthy()
  const datos = await respuesta.json()
  tokenTest = datos.idToken
  uidTest = datos.localId
  expect(tokenTest).toBeTruthy()
  expect(uidTest).toBeTruthy()
}

function authHeaders() {
  return { Authorization: `Bearer ${tokenTest}` }
}

test('el profesor crea un aula y atiende a un alumno contra el emulador', async ({ page, request }) => {
  await sesionAutenticada(request)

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
    const respuesta = await request.get(`${documentos}/profesores/${uid}/aulas`, { headers: authHeaders() })
    const datos = await respuesta.json()
    const aula = datos.documents?.find((documento: any) => documento.fields?.codigo?.stringValue === codigo)
    rutaAula = aula?.name ?? ''
    return rutaAula
  }).not.toBe('')

  const alumno = await request.patch(`${documentos}/alumnos/${uidTest}`, {
    data: { fields: { nombre: { stringValue: 'Ana' } } },
    headers: authHeaders(),
  })
  expect(alumno.ok()).toBeTruthy()
  const posicion = await request.post(`${origenFirestore}/${rutaAula}/cola`, {
    data: {
      fields: {
        alumno: { stringValue: uidTest },
        timestamp: { timestampValue: new Date().toISOString() },
      },
    },
    headers: authHeaders(),
  })
  expect(posicion.ok()).toBeTruthy()

  await expect(page.locator('.nombre-alumno')).toHaveText('Ana', { timeout: 30_000 })
  await expect(page.getByRole('button', { name: '1', exact: true }).first()).toBeVisible()
  await page.getByTestId('boton-siguiente').click()

  await expect(page.locator('.nombre-alumno')).toHaveText('', { timeout: 30_000 })
  await expect(page.getByRole('button', { name: '0', exact: true }).first()).toBeVisible()
  await expect.poll(async () => {
    const respuesta = await request.get(`${origenFirestore}/${rutaAula}/cola`, { headers: authHeaders() })
    const datos = await respuesta.json()
    return datos.documents?.length ?? 0
  }).toBe(0)
})
