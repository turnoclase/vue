export const usaEmuladores = import.meta.env.VITE_USE_EMULATORS === 'true'

export function claveLocal(clave: string, emuladores = usaEmuladores): string {
  return emuladores ? `emulador:${clave}` : clave
}
