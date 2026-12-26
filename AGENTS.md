# AGENTS.md — TurnoClase Vue

> **Fuente de verdad funcional:** el store `turnoclase-specs` vive en `../specs/` (`openspec store list`).
> Los specs de este repo son:
> - `../specs/openspec/specs/autenticacion-anonima/spec.md`
> - `../specs/openspec/specs/modelo-de-datos/spec.md`
> - `../specs/openspec/specs/generacion-de-codigos/spec.md` (proxy en el profesor)
> - `../specs/openspec/specs/gestion-de-aulas/spec.md`
> - `../specs/openspec/specs/cola-de-turnos/spec.md`
> - `../specs/openspec/specs/historial-de-aulas/spec.md`
>
> **La spec manda**: si el código y la spec difieren, primero se corrige la spec (o se crea una
> tarea de change) y después el código.

## Descripción del repositorio

Aplicaciones web de TurnoClase, equivalentes a las apps móviles de iOS y Android. Dos aplicaciones Vue 3
independientes desplegadas en GitHub Pages:

- **`turnoclase/`** — App del alumno. Unirse a un aula con código y gestionar el turno asignado.
  URL de producción: `https://turnoclase.github.io/vue/`
- **`turnoclaseprofesor/`** — App del profesor. Gestionar el aula, la cola de alumnos y la sesión de turnos.
  URL de producción: `https://turnoclase.github.io/vue/profesor/`

## Stack tecnológico

- **Lenguaje:** TypeScript 7 (compilador nativo Go)
- **Framework:** Vue 3 (`<script setup>` + Composition API)
- **Estado:** Pinia
- **Enrutamiento:** Vue Router 5 — modo hash (`createWebHashHistory`), obligatorio para GitHub Pages
- **Build:** Vite 6
- **CSS:** Bootstrap 5 + Bootstrap Icons
- **Comprobación de tipos:** vue-tsc vía `scripts/vue-tsc.cjs` (usa `@typescript/typescript6`; el binario `tsc` del proyecto sigue siendo TypeScript 7)
- **Backend:** Firebase (Auth anónima, Firestore, App Check con reCAPTCHA v3, Cloud Functions)
- **Runtime:** Node.js ^20.19.0 || >=22.12.0

## Estructura del repositorio

```
vue/
├── .github/workflows/deploy-turnoclase.yml   # CI/CD: compila ambas apps → GitHub Pages
├── turnoclase/                               # App del alumno
│   └── src/{components,composables,i18n,router,stores,styles,views}/
└── turnoclaseprofesor/                       # App del profesor
    └── src/{components,i18n,router,stores,views}/
```

## Comandos habituales

Desde el directorio de la app (`turnoclase/` o `turnoclaseprofesor/`):

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + build
npm run build-only   # sin type-check
npm run type-check   # vue-tsc (vía scripts/vue-tsc.cjs)
npm run preview      # Previsualizar el build
```

## Tests de aplicaciones

### Tests unitarios offline

Desde cada directorio de app. No necesitan red, Firebase ni emuladores:

```bash
npm test
```

### Tests auténticos contra Firebase Emulator Suite

**Precondiciones**: dependencias instaladas en ambas apps y en `backend/functions/`, Chromium de Playwright
instalado (`npx playwright install chromium`) y emuladores arrancados desde `backend/`:

```bash
firebase emulators:start --only auth,firestore,functions
```

Para desarrollo local, activar el flag explícito sin modificar `.env` ni apuntar a producción:

```bash
VITE_USE_EMULATORS=true npm run dev
```

Los feature tests compilan y arrancan automáticamente un `vite preview` con ese flag (alumno: puerto `4173`;
profesor: `4174`). Auth usa `9099`, Firestore `8080` y Functions `5001`; App Check usa un proveedor local.
Ejecutar desde cada directorio de app:

```bash
npm run test:e2e
```

### Modo demo y capturas

Las capturas demo aisladas de este cambio se generan en Android/iOS. Vue no tiene un `-demoMode` propio: sus
tests auténticos usan únicamente los emuladores y no deben emplearse como arnés de capturas.

## Variables de entorno

Cada app tiene `.env.example` con las variables requeridas. Copiar a `.env` (excluido de git) y
rellenar valores. En desarrollo, App Check imprime un token de depuración UUID en consola que hay que
registrar en Firebase Console → App Check. `VITE_USE_EMULATORS=false` es el valor por defecto; usar `true`
solo para la suite local.

## Firebase App Check

- En desarrollo (`import.meta.env.DEV`): token de depuración automático (visible en consola).
- En producción: `VITE_RECAPTCHA_SITE_KEY`.
- `initializeAppCheck` se llama en `firebase.ts` antes de cualquier servicio de Firebase.

## Diseño de UI — patrón común

- Círculo central con ResizeObserver; botones circulares colocados en el borde mediante trigonometría.
- **Modo dividido** (proporción horizontal del contenedor, `ancho >= alto`): la pantalla se parte 50/50.
  El panel izquierdo cruza todo el alto (alumno: histórico de aulas; profesor: cola de espera) y el círculo se
  centra en la mitad derecha, con un divisor de 1px centrado en la bisagra. En vertical la pantalla es de tamaño
  completo y el histórico/cola se accede por offcanvas. El tamaño del círculo sigue siendo
  `0.70 × min(pane)` con el offset `(8, -12)` aplicado al pane.
- Iconos SVG propios: `IconFlecha`, `IconEquis`, `IconRecargar`, `IconPersona`.
- Variables CSS `--azul`/`--rojo`/`--amarillo`/`--gris`. Alumno: círculo gris. Profesor: círculo amarillo.
- La app del profesor soporta navegación entre aulas con gesto de arrastre (touch y ratón).

### Modo oscuro

Ambas apps (Vue, alumno y profesor) siguen la preferencia `prefers-color-scheme` del sistema —sin selector
manual—, igual que iOS y Android. Reglas:

- `:root` de `main.scss` define los tokens semánticos (`--bg`, `--surface`, `--text`, `--text-muted`, `--border`,
  `--hover`, `--divisor`) para el tema claro; el override vive en el media query `(prefers-color-scheme: dark)`
  (fondo negro `#000000`, superficies `#1a1a1a`, texto claro). No fijar colores del fondo, texto, bordes o hover
  fuera del círculo con literales: usar los tokens.
- Incluye además los overrides Bootstrap dentro del media query (`--bs-body-bg`, `--bs-body-color`,
  `--bs-border-color`, `--bs-secondary-bg`, `--bs-text-muted`, tint de `.btn-close` y `.btn-outline-secondary`,
  fondo/color de `.form-control`/`.form-select`, borde/fondo de `.list-group-item`).
- El fondo de pantalla (`.pantalla-completa`) se dibuja con `--bg`; el panel izquierdo se dibuja directamente
  sobre ese fondo (sin fondo propio); el offcanvas y los modales usan `--surface`; los divisores y separadores
  usan los tokens de borde/hover (p. ej. `--divisor`).
- El círculo principal y todo lo dibujado sobre él (botones de marca azul/rojo/amarillo/gris, badges de código
  y de número, inputs pills, etiquetas, texto del estado) NO cambian en modo oscuro.
- `:root` define `color-scheme: light dark` y las metas `color-scheme` y `theme-color` (claro `#ffffff`,
  oscuro `#000000`) en `index.html`.

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy-turnoclase.yml` se dispara en cada push a `master` que afecte a
`turnoclase/**`, `turnoclaseprofesor/**` o al workflow. Las variables de entorno se pasan como GitHub
Secrets (`VITE_*`) y `BASE_PATH` como variable de entorno de Node (sin prefijo `VITE_`).

## Convenciones

- `<script setup lang="ts">` en todos los componentes.
- Alias `@` apunta a `src/` en ambas apps.
- El estado global va en stores de Pinia (`src/stores/`).
- Componentes en PascalCase; vistas sufijadas con `View.vue`.
- Stores con el patrón `use<Nombre>Store`.
- No usar la Options API.
- No modificar `tsconfig*.json` ni `vite.config.ts` salvo necesidad justificada.
- Los componentes compartidos están **duplicados intencionalmente** en ambas apps (no hay paquete compartido).

## Commits

- Mensaje en español, en imperativo y conciso.
- Un commit por característica o cambio cohesionado.
- **Antes de hacer el commit**, verificar `npm run build`.

## Consideraciones para agentes

- El modo hash de Vue Router es obligatorio (GitHub Pages no reescribe rutas SPA).
- El UID del profesor **debe persistir** en localStorage (el spec `autenticacion-anonima`).
- Al modificar el código que implementa un spec de este repo, sincronizar la spec y el código en el mismo commit.
