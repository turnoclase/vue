import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { CustomProvider, initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import { usaEmuladores } from '@/entorno'

// En desarrollo, Firebase App Check genera un token de debug que se muestra
// en la consola del navegador. Ese token hay que registrarlo en:
// Firebase Console → App Check → Apps → (tu app web) → Manage debug tokens
if (import.meta.env.DEV && !usaEmuladores) {
  // @ts-ignore
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// El nombre de la app forma parte de las claves de persistencia de Auth.
const app = initializeApp(firebaseConfig, usaEmuladores ? 'emulador' : '[DEFAULT]')

initializeAppCheck(app, {
  provider: usaEmuladores
    ? new CustomProvider({
        getToken: async () => ({ token: 'emulator', expireTimeMillis: Date.now() + 3_600_000 }),
      })
    : new ReCaptchaV3Provider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
  isTokenAutoRefreshEnabled: true,
})

export const auth = getAuth(app)
export const db = getFirestore(app)
export const functions = getFunctions(app, 'europe-west1')

if (usaEmuladores) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
