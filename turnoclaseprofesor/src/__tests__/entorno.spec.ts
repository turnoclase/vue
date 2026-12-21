import { describe, expect, it } from 'vitest'
import { claveLocal } from '@/entorno'

describe('almacenamiento por entorno', () => {
  it('separa las claves del emulador sin alterar las de producción', () => {
    expect(claveLocal('profesorUid', true)).toBe('emulador:profesorUid')
    expect(claveLocal('profesorUid', false)).toBe('profesorUid')
  })
})
