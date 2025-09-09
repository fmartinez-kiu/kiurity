import { ClarityClient } from '../src/clarityClient'

// Utilidad para limpiar DOM y globals antes de cada test
function resetDom() {
  // Limpiar todos los scripts añadidos
  const scripts = Array.from(document.querySelectorAll('script'))
  for (const s of scripts) {
    if (s.parentNode) s.parentNode.removeChild(s)
  }
  // Resetear claridad
  ;(window as any).clarity = undefined
  document.body.innerHTML = ''
  document.head.innerHTML = ''
}

describe('ClarityClient', () => {
  beforeEach(() => {
    resetDom()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('load() inyecta el script de Clarity correctamente', () => {
    const client = new ClarityClient({ projectId: 'PID', autoload: false, debug: true })

    client.load()

    const injected = document.querySelectorAll('script[src^="https://www.clarity.ms/tag/"]')
    expect(injected.length).toBe(1)
    expect((injected[0] as HTMLScriptElement).src).toContain('/tag/PID')
  })

  test('setConsent() usa consentv2 con parámetros correctos', () => {
    const client = new ClarityClient({ projectId: 'PID', autoload: false })

    // Cargar y simular que clarity está listo
    client.load()
    ;(window as any).clarity = jest.fn()
    // Disparar onload del script simulado
    const script = document.querySelector('script[src*="clarity.ms"]') as HTMLScriptElement
    expect(script).toBeTruthy()
    // Ejecutar el handler de onload manualmente
    script.onload && script.onload(new Event('load'))

    client.setConsent({ ad: true, analytics: false })

    expect((window as any).clarity).toHaveBeenCalledWith('consentv2', { ad: 'granted', analytics: 'denied' })
    expect((window as any).clarity).toHaveBeenCalledWith('consent', 'denied')
  })

  test('set() y event() encolan si Clarity no está listo', () => {
    const client = new ClarityClient({ projectId: 'PID', autoload: false })

    // No llamamos a load aún
    ;(window as any).clarity = undefined

    // Espiamos métodos privados mediante comportamiento: no debe llamar a clarity inmediatamente
    const claritySpy = jest.fn()
    ;(window as any).clarity = claritySpy

    client.set('role', 'admin')
    client.event('clicked', { x: 1 })

    // Como ready es false, no debe haberse invocado clarity
    expect(claritySpy).not.toHaveBeenCalled()
  })

  test('la cola se procesa tras cargar Clarity', () => {
    const client = new ClarityClient({ projectId: 'PID', autoload: false })

    // Encolar eventos previos a load
    client.set('feature', 'A')
    client.event('early', { ok: true })

    // Mock clarity y disparar carga
    ;(window as any).clarity = jest.fn()
    client.load()
    const script = document.querySelector('script[src*="clarity.ms"]') as HTMLScriptElement
    script.onload && script.onload(new Event('load'))

    expect((window as any).clarity).toHaveBeenCalledWith('set', 'feature', 'A')
    expect((window as any).clarity).toHaveBeenCalledWith('event', 'early', { ok: true })
  })

  test('masking automático y selectores custom', () => {
    document.body.innerHTML = `
      <input type="password" id="pwd" />
      <input type="email" id="email" />
      <div class="secret"></div>
    `

    const client = new ClarityClient({ projectId: 'PID', autoload: false, maskSelectors: ['.secret'] })

    // applyMasking se llama en el constructor y nuevamente en load onload
    const pwd = document.getElementById('pwd') as HTMLElement
    const email = document.getElementById('email') as HTMLElement
    const secret = document.querySelector('.secret') as HTMLElement

    expect(pwd.getAttribute('data-clarity-mask')).toBe('true')
    expect(email.getAttribute('data-clarity-mask')).toBe('true')
    expect(secret.getAttribute('data-clarity-mask')).toBe('true')
  })

  test('use(plugin) ejecuta el plugin cuando Clarity está listo y después de load', () => {
    const client = new ClarityClient({ projectId: 'PID', autoload: false })
    const plugin = jest.fn()

    client.use(plugin) // aún no ready, no debería ejecutarse
    expect(plugin).not.toHaveBeenCalled()

    ;(window as any).clarity = jest.fn()
    client.load()
    const script = document.querySelector('script[src*="clarity.ms"]') as HTMLScriptElement
    script.onload && script.onload(new Event('load'))

    expect(plugin).toHaveBeenCalledTimes(1)
    // El plugin recibe la API pública
    const [apiArg] = plugin.mock.calls[0]
    expect(typeof apiArg.load).toBe('function')
    expect(typeof apiArg.set).toBe('function')
    expect(typeof apiArg.event).toBe('function')
    expect(typeof apiArg.setConsent).toBe('function')
  })
})
