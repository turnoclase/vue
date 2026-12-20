import { describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useLayoutCirculo } from '@/composables/useLayoutCirculo'

vi.stubGlobal('ResizeObserver', class {
  observe() {}
  disconnect() {}
})

function montarLayout() {
  let layout!: ReturnType<typeof useLayoutCirculo>
  const componente = defineComponent({
    setup() {
      const container = ref<HTMLElement | null>(null)
      layout = useLayoutCirculo(container)
      return { container }
    },
    template: '<div ref="container"></div>',
  })
  const wrapper = mount(componente, {
    attachTo: document.body,
    beforeMount() {
      HTMLElement.prototype.getBoundingClientRect = () => ({
        width: 400, height: 800, top: 0, left: 0, right: 400, bottom: 800,
        x: 0, y: 0, toJSON: () => ({}),
      })
    },
  })
  return { layout, wrapper }
}

describe('useLayoutCirculo', () => {
  it('centra el círculo en pantalla completa en vertical con offset óptico', () => {
    const { layout, wrapper } = montarLayout()
    expect(layout.modoDividido.value).toBe(false)
    expect(layout.tamanoCirculo.value).toBe(280)
    expect(layout.centroX.value).toBe(208)
    expect(layout.centroY.value).toBe(388)
    expect(layout.posicionEnBorde(90).x).toBe(348)
    wrapper.unmount()
  })

  it('centra el círculo en la mitad derecha en horizontal', () => {
    const { layout, wrapper } = montarLayout()
    layout.ancho.value = 800
    layout.alto.value = 400
    expect(layout.modoDividido.value).toBe(true)
    expect(layout.paneX.value).toBe(400)
    expect(layout.paneAncho.value).toBe(400)
    expect(layout.tamanoCirculo.value).toBe(280)
    expect(layout.centroX.value).toBe(608)
    expect(layout.centroY.value).toBe(188)
    wrapper.unmount()
  })
})
