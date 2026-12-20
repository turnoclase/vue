import { afterEach, describe, expect, it, vi } from 'vitest'
import { nombreAleatorio } from '@/composables/nombres'

function idioma(valor: string) {
  Object.defineProperty(navigator, 'language', { configurable: true, value: valor })
}

afterEach(() => vi.restoreAllMocks())

describe('nombreAleatorio', () => {
  it('usa la lista española para idiomas españoles', () => {
    idioma('es-EU')
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(nombreAleatorio()).toBe('Jose')
  })

  it('usa la lista inglesa para el resto de idiomas', () => {
    idioma('eu')
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(nombreAleatorio()).toBe('Oliver')
  })

  it('siempre devuelve un nombre en el límite superior del aleatorio', () => {
    idioma('en')
    vi.spyOn(Math, 'random').mockReturnValue(0.999999)
    expect(nombreAleatorio()).not.toBe('')
  })
})
