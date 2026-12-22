import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useConexionStore } from '@/stores/conexion'

const mocks = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  onSnapshot: vi.fn(),
  push: vi.fn(),
}))

vi.mock('firebase/auth', () => ({ signInAnonymously: mocks.signInAnonymously, signOut: mocks.signOut }))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn((...args) => ({ kind: 'collection', args })),
  collectionGroup: vi.fn(() => ({ kind: 'collectionGroup' })),
  doc: vi.fn((...args) => ({ kind: 'doc', args })),
  addDoc: vi.fn(),
  setDoc: mocks.setDoc,
  deleteDoc: vi.fn(),
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  query: vi.fn((valor) => valor),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  onSnapshot: mocks.onSnapshot,
  serverTimestamp: vi.fn(() => 'timestamp'),
}))
vi.mock('@/firebase', () => ({ auth: {}, db: {} }))
vi.mock('@/router', () => ({ default: { push: mocks.push } }))
vi.mock('@/composables/nombres', () => ({ nombreAleatorio: () => 'Ana' }))

describe('store conexion', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('mantiene el histórico y valida los datos necesarios para conectar', () => {
    localStorage.setItem('historicoAulas', JSON.stringify([{ id: 'a1', codigo: 'BE131', etiqueta: '' }]))
    localStorage.setItem('codigoAula', 'BE131')
    const store = useConexionStore()
    store.placeholder = 'Ana'

    expect(store.puedeConectar).toBe(true)
    store.actualizarEtiqueta('a1', 'Matemáticas')
    expect(store.historicoAulas[0]?.etiqueta).toBe('Matemáticas')
    store.eliminarDelHistorico('a1')
    expect(store.historicoAulas).toEqual([])
    expect(JSON.parse(localStorage.getItem('historicoAulas') ?? '[]')).toEqual([])
  })

  it('limpia el aula actual al cancelar la conexión', async () => {
    const store = useConexionStore()
    store.codigoAulaActual = 'BE131'

    await store.cancelar()

    expect(store.codigoAulaActual).toBe('')
    expect(mocks.push).toHaveBeenCalledWith('/')
  })

  it('autentica, registra al alumno y muestra su turno con Firebase mockeado', async () => {
    const aulaRef = { id: 'aula-1' }
    const posicionRef = { id: 'posicion-1' }
    mocks.signInAnonymously.mockResolvedValue({ user: { uid: 'alumno-1', getIdToken: vi.fn().mockResolvedValue('token') } })
    mocks.setDoc.mockResolvedValue(undefined)
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [{ id: aulaRef.id, ref: aulaRef }] })
      .mockResolvedValueOnce({ docs: [{ id: posicionRef.id, ref: posicionRef }] })
      .mockResolvedValueOnce({ size: 1 })
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ timestamp: { toDate: () => new Date() } }),
    })
    mocks.onSnapshot.mockImplementation((referencia, callback) => {
      if (referencia === aulaRef) {
        callback({ exists: () => true, data: () => ({ codigo: 'BE131', espera: 5 }), ref: aulaRef })
      } else if (referencia === posicionRef) {
        callback({ exists: () => true })
      } else {
        callback({})
      }
      return vi.fn()
    })

    const store = useConexionStore()
    store.codigoAula = 'be131'
    store.nombreUsuario = 'Ana'
    await store.conectar()

    await vi.waitFor(() => expect(store.estadoTurno).toEqual({ tipo: 'esTuTurno' }))
    expect(mocks.signInAnonymously).toHaveBeenCalledOnce()
    expect(mocks.setDoc).toHaveBeenCalledWith(expect.anything(), { nombre: 'Ana' }, { merge: true })
    expect(mocks.push).toHaveBeenCalledWith('/turno')
    expect(store.codigoAulaActual).toBe('BE131')
    expect(localStorage.getItem('codigoAula')).toBe('BE131')
  })
})
