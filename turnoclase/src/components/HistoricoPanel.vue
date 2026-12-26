<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useConexionStore } from '@/stores/conexion'

const { t } = useI18n()

const emit = defineEmits<{
  seleccionar: [codigo: string]
}>()

const store = useConexionStore()
const modoEdicion = ref(false)
const editandoId = ref<string | null>(null)
const textoEdicion = ref('')

const hayAulas = computed(() => store.historicoAulas.length > 0)

function seleccionar(codigo: string) {
  emit('seleccionar', codigo)
}

function alternarEdicion() {
  modoEdicion.value = !modoEdicion.value
  if (!modoEdicion.value) {
    editandoId.value = null
  }
}

function iniciarEdicion(id: string, etiquetaActual: string) {
  editandoId.value = id
  textoEdicion.value = etiquetaActual
}

function guardarEdicion(id: string) {
  store.actualizarEtiqueta(id, textoEdicion.value.trim())
  editandoId.value = null
}

function cancelarEdicion() {
  editandoId.value = null
}
</script>

<script lang="ts">
// Directiva v-focus para el input de edición
export default {
  directives: {
    focus: {
      mounted(el: HTMLElement) {
        el.focus()
      },
    },
  },
}
</script>

<template>
  <div class="historico-panel">
    <!-- Cabecera: título + botón de edición -->
    <div class="historico-header d-flex justify-content-between align-items-center mb-3">
      <h5 class="mb-0 fw-semibold">{{ t('historico_titulo') }}</h5>
      <button
        v-if="hayAulas"
        type="button"
        class="btn btn-link btn-sm p-0 historico-boton-edicion"
        @click="alternarEdicion"
      >
        {{ modoEdicion ? t('listo') : t('editar') }}
      </button>
    </div>

    <!-- Lista vacía -->
    <div v-if="!hayAulas" class="historico-vacio text-center text-muted py-4">
      <i class="bi bi-clock-history fs-1 d-block mb-2" />
      <span>{{ t('historico_vacio') }}</span>
    </div>

    <!-- Lista -->
    <ul v-else class="list-unstyled mb-0">
      <li
        v-for="aula in store.historicoAulas"
        :key="aula.id"
        class="historico-item d-flex align-items-center gap-2 py-2"
      >
        <!-- Código (badge, seleccionable) -->
        <span
          class="badge rounded-pill historico-codigo"
          :class="{ 'historico-codigo--activa': aula.codigo === store.codigoAulaActual }"
          @click="seleccionar(aula.codigo)"
        >
          {{ aula.codigo }}
        </span>

        <!-- Etiqueta o editor inline -->
        <div class="flex-grow-1" @click="iniciarEdicion(aula.id, aula.etiqueta)">
          <template v-if="editandoId === aula.id">
            <input
              v-focus
              class="form-control form-control-sm"
              type="text"
              v-model="textoEdicion"
              maxlength="20"
              :placeholder="t('historico_etiqueta_placeholder')"
              @blur="guardarEdicion(aula.id)"
              @keydown.enter="guardarEdicion(aula.id)"
              @keydown.escape="cancelarEdicion"
              @click.stop
            />
          </template>
          <template v-else>
            <span v-if="aula.etiqueta" class="historico-etiqueta">{{ aula.etiqueta }}</span>
            <span v-else class="historico-sin-etiqueta fst-italic text-muted">{{ t('historico_sin_etiqueta') }}</span>
          </template>
        </div>

        <!-- Borrar (solo en modo edición) -->
        <button
          v-if="modoEdicion"
          type="button"
          class="btn btn-sm text-danger p-0"
          style="line-height: 1;"
          @click="store.eliminarDelHistorico(aula.id)"
        >
          <i class="bi bi-trash" />
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.historico-panel {
  height: 100%;
  overflow-y: auto;
  padding: 20px;
}

.historico-header {
  border-bottom: 1px solid var(--border);
  padding-bottom: 12px;
}

.historico-boton-edicion {
  font-size: 14px;
  text-decoration: none;
}

.historico-item {
  border-bottom: 1px solid var(--border);
}

.historico-item:last-child {
  border-bottom: none;
}

.historico-codigo {
  background: var(--gris);
  color: #333;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  padding: 6px 12px;
  white-space: nowrap;
}

.historico-codigo--activa {
  background: var(--rojo);
  color: #fff;
}

.historico-codigo--activa:hover {
  background: var(--rojo);
}

.historico-codigo:hover {
  background: #ccc;
}

.historico-etiqueta {
  font-size: 15px;
  color: var(--text);
  cursor: pointer;
}

.historico-sin-etiqueta {
  font-size: 15px;
  cursor: pointer;
}

.historico-vacio {
  color: var(--text-muted);
}
</style>