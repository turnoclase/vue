import { ref, computed, onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Geometría del círculo principal a partir del tamaño del contenedor.
 *
 * En vertical la pantalla es de tamaño completo y el círculo se centra en ella.
 * En horizontal (modo dividido, `ancho >= alto`) la pantalla se parte 50/50:
 * el panel izquierdo (histórico) cruza todo el alto y el círculo se centra en
 * la mitad derecha, con un divisor de 1px centrado en la bisagra.
 */
export function useLayoutCirculo(containerRef: Ref<HTMLElement | null>) {
  const ancho = ref(0)
  const alto = ref(0)

  /** true cuando la proporción del contenedor es horizontal (modo dividido). */
  const modoDividido = computed(() => ancho.value >= alto.value)

  // Rectángulo sobre el que se centra el círculo: la pantalla completa en
  // vertical y la mitad derecha en modo dividido.
  const paneX = computed(() => (modoDividido.value ? ancho.value / 2 : 0))
  const paneAncho = computed(() => (modoDividido.value ? ancho.value / 2 : ancho.value))
  const paneAlto = computed(() => alto.value)

  const tamanoCirculo = computed(
    () => Math.min(paneAncho.value, paneAlto.value) * 0.7,
  )
  const centroX = computed(() => paneX.value + paneAncho.value / 2 + 8)
  const centroY = computed(() => paneAlto.value / 2 - 12)
  const radio = computed(() => tamanoCirculo.value / 2)

  function posicionEnBorde(angulo: number) {
    const rad = ((angulo - 90) * Math.PI) / 180
    return {
      x: centroX.value + radio.value * Math.cos(rad),
      y: centroY.value + radio.value * Math.sin(rad),
    }
  }

  let ro: ResizeObserver | null = null

  onMounted(() => {
    ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const rect = entry.contentRect
      ancho.value = rect.width
      alto.value = rect.height
    })
    if (containerRef.value) {
      ro.observe(containerRef.value)
      const rect = containerRef.value.getBoundingClientRect()
      ancho.value = rect.width
      alto.value = rect.height
    }
  })

  onUnmounted(() => {
    ro?.disconnect()
  })

  return {
    ancho,
    alto,
    modoDividido,
    paneX,
    paneAncho,
    paneAlto,
    tamanoCirculo,
    centroX,
    centroY,
    radio,
    posicionEnBorde,
  }
}