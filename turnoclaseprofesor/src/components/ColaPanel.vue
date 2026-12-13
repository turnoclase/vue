<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAulaStore } from '@/stores/aula'
import ListaColaAlumnos from '@/components/ListaColaAlumnos.vue'

const { t } = useI18n()
const store = useAulaStore()

// El botón Editar/Hecho gobierna la visibilidad de los botones de borrar de
// cada alumno. Arranca inactivo: los botones de borrar aparecen sólo al pulsar
// «Editar», igual que en las apps móviles.
const modoEdicion = ref(false)
</script>

<template>
  <div class="cola-panel d-flex flex-column h-100">
    <!-- Cabecera: título + botón de edición -->
    <div class="cola-panel-header d-flex justify-content-between align-items-center mb-3">
      <h5 class="mb-0 fw-semibold">{{ t('cola_de_espera') }}</h5>
      <button
        v-if="store.alumnosEnCola.length > 0"
        type="button"
        class="btn btn-link btn-sm p-0 cola-panel-boton-edicion"
        @click="modoEdicion = !modoEdicion"
      >
        {{ modoEdicion ? t('hecho') : t('editar') }}
      </button>
    </div>

    <!-- Contenido reutilizado -->
    <div class="cola-panel-cuerpo flex-grow-1 overflow-auto">
      <ListaColaAlumnos :modo-edicion="modoEdicion" />
    </div>
  </div>
</template>

<style scoped>
.cola-panel {
  background: white;
  height: 100%;
  padding: 20px;
}

.cola-panel-header {
  border-bottom: 1px solid #eee;
  padding-bottom: 12px;
  flex-shrink: 0;
}

.cola-panel-boton-edicion {
  font-size: 14px;
  text-decoration: none;
}

.cola-panel-cuerpo {
  min-height: 0;
}
</style>