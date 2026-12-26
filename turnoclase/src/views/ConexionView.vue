<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useConexionStore } from '@/stores/conexion'
import { useLayoutCirculo } from '@/composables/useLayoutCirculo'
import BotonCircularIcono from '@/components/BotonCircularIcono.vue'
import IconFlecha from '@/components/icons/IconFlecha.vue'
import IconPersona from '@/components/icons/IconPersona.vue'
import HistoricoPanel from '@/components/HistoricoPanel.vue'
import HistoricoView from '@/views/HistoricoView.vue'

const { t } = useI18n()
const store = useConexionStore()

const containerRef = ref<HTMLDivElement | null>(null)
const {
  modoDividido,
  tamanoCirculo,
  centroX,
  centroY,
  posicionEnBorde,
} = useLayoutCirculo(containerRef)

const mostrarHistorico = ref(false)
const codigoRef = ref<HTMLInputElement | null>(null)
const nombreRef = ref<HTMLInputElement | null>(null)

const posFlecha = computed(() => posicionEnBorde(150))

const BOTON = 72

function estiloBoton(pos: { x: number; y: number }) {
  return {
    position: 'absolute' as const,
    left: `${pos.x - BOTON / 2}px`,
    top: `${pos.y - BOTON / 2}px`,
    width: `${BOTON}px`,
    height: `${BOTON}px`,
  }
}

onMounted(() => {
  store.iniciar()
})

function onCodigoCambia(e: Event) {
  const val = (e.target as HTMLInputElement).value
  store.codigoAula = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)
  ;(e.target as HTMLInputElement).value = store.codigoAula
}

function onCodigoKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    nombreRef.value?.focus()
  }
}

function onNombreKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && store.puedeConectar) {
    store.conectar()
  }
}

function seleccionarCodigo(codigo: string) {
  store.codigoAula = codigo
  mostrarHistorico.value = false
}
</script>

<template>
  <div ref="containerRef" class="pantalla-completa" @click.self="(containerRef as HTMLElement | null)?.focus()">
    <!-- Panel izquierdo (histórico) en modo dividido -->
    <template v-if="modoDividido">
      <div class="panel-izquierdo">
        <HistoricoPanel @seleccionar="seleccionarCodigo" />
      </div>
      <div class="divisor" />
    </template>

    <!-- Círculo gris principal -->
    <div
      class="circulo-principal"
      :style="{
        width: `${tamanoCirculo}px`,
        height: `${tamanoCirculo}px`,
        left: `${centroX - tamanoCirculo / 2}px`,
        top: `${centroY - tamanoCirculo / 2}px`,
      }"
      @click.self="($event.currentTarget as HTMLElement)?.focus()"
    >
      <!-- Icono de fondo -->
      <div class="icono-fondo" :style="{ width: `${tamanoCirculo * 0.6}px`, height: `${tamanoCirculo * 0.6}px` }">
        <IconPersona />
      </div>

      <!-- Formulario centrado -->
      <div class="formulario-centro">
        <div class="campo-grupo mb-3">
          <label class="etiqueta-campo">{{ t('aula') }}</label>
          <div class="input-con-boton">
            <input
              ref="codigoRef"
              class="input-circular"
              :class="{ 'input-circular--con-boton': store.historicoAulas.length > 0 && !modoDividido }"
              type="text"
              maxlength="5"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="characters"
              spellcheck="false"
              inputmode="text"
              data-testid="campo-aula"
              placeholder="BE131"
              :value="store.codigoAula"
              @input="onCodigoCambia"
              @keydown="onCodigoKeydown"
            />
            <button
              v-if="store.historicoAulas.length > 0 && !modoDividido"
              class="boton-historico"
              @click.stop="mostrarHistorico = true"
            >
              <i class="bi bi-funnel" />
            </button>
          </div>
        </div>

        <div class="campo-grupo">
          <label class="etiqueta-campo">{{ t('nombre') }}</label>
          <input
            ref="nombreRef"
            class="input-circular"
            type="text"
            maxlength="15"
            autocapitalize="words"
            autocomplete="given-name"
            data-testid="campo-nombre"
            v-model="store.nombreUsuario"
            :placeholder="store.placeholder"
            @keydown="onNombreKeydown"
          />
        </div>
      </div>
    </div>

    <!-- Botón flecha (azul, 150°) -->
    <div :style="estiloBoton(posFlecha)" :class="{ 'opacity-40': !store.puedeConectar }">
      <BotonCircularIcono
        data-testid="boton-conectar"
        aria-label="Conectar"
        color-fondo="var(--azul)"
        color-icono="white"
        :tamanyo="BOTON"
        :disabled="!store.puedeConectar"
        @click="store.conectar()"
      >
        <IconFlecha />
      </BotonCircularIcono>
    </div>

    <!-- Histórico offcanvas (solo en vertical) -->
    <HistoricoView
      v-if="mostrarHistorico && !modoDividido"
      @cerrar="mostrarHistorico = false"
      @seleccionar="seleccionarCodigo"
    />
  </div>
</template>

<style scoped>
.pantalla-completa {
  position: fixed;
  inset: 0;
  background: var(--bg);
  overflow: hidden;
}

/* ── Modo dividido: panel izquierdo + divisor ─────────────────── */
.panel-izquierdo {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 50%;
  overflow-y: auto;
  z-index: 1;
}

.divisor {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--divisor);
  z-index: 2;
}

.circulo-principal {
  position: absolute;
  border-radius: 50%;
  background: var(--gris);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.icono-fondo {
  position: absolute;
  opacity: 0.025;
  pointer-events: none;
  color: #212529;
}

.formulario-centro {
  position: relative;
  z-index: 1;
  width: 70%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.campo-grupo {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.etiqueta-campo {
  font-size: 16px;
  font-weight: 400;
  letter-spacing: 0.08em;
  color: #333;
  margin-bottom: 4px;
  text-transform: uppercase;
}

.input-circular {
  color: #212529;
  background: white;
  border: none;
  border-radius: 100px;
  text-align: center;
  font-size: 22px;
  padding: 8px 16px;
  width: 100%;
  outline: none;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}

.input-circular::placeholder {
  color: #bbb;
}

.input-circular--con-boton {
  padding-right: 38px;
  padding-left: 38px;
}

.input-con-boton {
  position: relative;
  width: 100%;
}

.boton-historico {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  width: 30px;
  height: 30px;
  background: transparent;
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(0, 0, 0, 0.4);
  font-size: 18px;
  cursor: pointer;
}

.opacity-40 {
  opacity: 0.4;
}
</style>