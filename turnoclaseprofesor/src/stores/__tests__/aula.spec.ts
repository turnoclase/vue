import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAulaStore } from '@/stores/aula'

const mocks = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  addDoc: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  onSnapshot: vi.fn(),
  nuevoCodigo: vi.fn(),
}))

vi.mock('firebase/auth', () => ({ signInAnonymously: mocks.signInAnonymously, signOut: mocks.signOut }))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn((...args) => ({ kind: 'collection', args })),
  collectionGroup: vi.fn(),
  doc: vi.fn((...args) => ({ kind: 'doc', args })),
  addDoc: mocks.addDoc,
  setDoc: mocks.setDoc,
  updateDoc: vi.fn(),
  deleteDoc: mocks.deleteDoc,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  query: vi.fn((valor) => valor),
  where: vi.fn(),
  orderBy: vi.fn(),
  onSnapshot: mocks.onSnapshot,
  serverTimestamp: vi.fn(() => 'timestamp'),
  writeBatch: vi.fn(),
}))
vi.mock('firebase/functions', () => ({ httpsCallable: vi.fn(() => mocks.nuevoCodigo) }))
vi.mock('@/firebase', () => ({ auth: {}, db: {}, functions: {} }))

describe('store aula', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('crea un aula mediante Functions y atiende al primer alumno', async () => {
    const aulaRef = { id: 'aula-1' }
    const posicionRef = { id: 'posicion-1' }
    const alumnoEnCola = { id: posicionRef.id, ref: posicionRef, data: () => ({ alumno: 'alumno-1' }) }
    mocks.signInAnonymously.mockResolvedValue({ user: { uid: 'profesor-1', getIdToken: vi.fn().mockResolvedValue('token') } })
    mocks.nuevoCodigo.mockResolvedValue({ data: { codigo: 'BE131' } })
    mocks.addDoc.mockResolvedValue(aulaRef)
    mocks.setDoc.mockResolvedValue(undefined)
    mocks.deleteDoc.mockResolvedValue(undefined)
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [alumnoEnCola] })
    mocks.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ nombre: 'Ana' }) })
    mocks.onSnapshot.mockImplementation((referencia, callback) => {
      if (referencia === aulaRef) {
        callback({
          exists: () => true,
          data: () => ({ codigo: 'BE131', pin: '1234', espera: 5 }),
        })
      } else {
        callback({ docs: [alumnoEnCola] })
      }
      return vi.fn()
    })

    const store = useAulaStore()
    await store.iniciar()

    await vi.waitFor(() => expect(store.nombreAlumno).toBe('Ana'))
    expect(mocks.nuevoCodigo).toHaveBeenCalledOnce()
    expect(mocks.addDoc).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ codigo: 'BE131', espera: 5 }))
    expect(store.codigoAula).toBe('BE131')
    expect(store.enCola).toBe(1)
    expect(localStorage.getItem('profesorUid')).toBe('profesor-1')

    await store.mostrarSiguiente(true)
    expect(mocks.setDoc).toHaveBeenCalledOnce()
    expect(mocks.deleteDoc).toHaveBeenCalledWith(posicionRef)
    expect(store.nombreAlumno).toBe('')
  })
})
