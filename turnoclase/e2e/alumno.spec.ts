import { expect, test } from '@playwright/test'

const origenFirestore = 'http://127.0.0.1:8080/v1'
const firestore = `${origenFirestore}/projects/turnoclase-eu/databases/(default)/documents`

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

test('el alumno entra, se encola y muestra su turno contra el emulador', async ({ page, request }) => {
  await sesionAutenticada(request)

  const aulaUrl = `${firestore}/profesores/${uidTest}/aulas`
  const respuestaAula = await request.post(aulaUrl, {
    data: { fields: { codigo: { stringValue: 'ZZ999' }, espera: { integerValue: '0' }, pin: { stringValue: '1234' } } },
    headers: authHeaders(),
  })
  expect(respuestaAula.ok()).toBeTruthy()
  const datosAula = await respuestaAula.json()
  const aulaFirebase = datosAula.name as string

  await page.addInitScript(() => localStorage.setItem('codigoAula', 'PROD1'))
  await page.goto('/')
  await page.getByTestId('campo-aula').fill('ZZ999')
  await page.getByTestId('campo-nombre').fill('Ana')
  await page.getByTestId('boton-conectar').click()

  await expect(page.locator('.texto-turno')).toHaveText('¡Es tu turno!', { timeout: 30_000 })
  expect(await page.evaluate(() => localStorage.getItem('emulador:codigoAula'))).toBe('ZZ999')
  expect(await page.evaluate(() => localStorage.getItem('codigoAula'))).toBe('PROD1')
  await expect.poll(async () => {
    const respuesta = await request.get(`${origenFirestore}/${aulaFirebase}/cola`, { headers: authHeaders() })
    const datos = await respuesta.json()
    return datos.documents?.length ?? 0
  }).toBe(1)

  const respuestaCola = await request.get(`${origenFirestore}/${aulaFirebase}/cola`, { headers: authHeaders() })
  const cola = await respuestaCola.json()
  for (const documento of cola.documents ?? []) {
    await request.delete(`http://127.0.0.1:8080/v1/${documento.name}`, { headers: authHeaders() })
  }
  await expect(page.locator('.texto-turno')).toHaveText('Pulsa ⟳ para pedir turno', { timeout: 30_000 })
})
