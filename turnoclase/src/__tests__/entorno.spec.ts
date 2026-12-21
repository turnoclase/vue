import { describe, expect, it } from 'vitest'
import { claveLocal } from '@/entorno'

describe('almacenamiento por entorno', () => {
  it('separa las claves del emulador sin alterar las de producción', () => {
    expect(claveLocal('historicoAulas', true)).toBe('emulador:historicoAulas')
    expect(claveLocal('historicoAulas', false)).toBe('historicoAulas')
  })
})
