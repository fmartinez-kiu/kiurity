# kiu-clarity

SDK TypeScript para integrar Microsoft Clarity en proyectos web y Vue 2/3. Incluye manejo de consentimiento (Consent API V2), masking configurable, soporte multi‑entorno, envío de metadata y eventos personalizados, y un sistema de plugins.

## Instalación

```bash
npm install kiu-clarity
```

```bash
yarn add kiu-clarity
```

## Uso como cliente independiente (sin Vue)

```ts
import ClarityClient from 'kiu-clarity'

const clarity = new ClarityClient({
  projectId: 'YOUR_PROJECT_ID',
  autoload: true, // carga automática del script (por defecto true)
})

// Consentimiento (V2): usa booleanos -> granted/denied
clarity.setConsent({ ad: true, analytics: true })

// Metadata personalizada
clarity.set('user_plan', 'premium')

// Evento personalizado con datos
clarity.event('checkout_completed', { amount: 250 })
```

## Uso en Vue 2

```ts
import Vue from 'vue'
import ClarityClient from 'kiu-clarity'

Vue.use(ClarityClient, { projectId: 'YOUR_PROJECT_ID', autoload: true })

// En un componente
export default {
  methods: {
    checkout() {
      this.$clarity.set('user_plan', 'premium')
      this.$clarity.event('checkout_completed')
    },
  },
}
```

## Uso en Vue 3

```ts
import { createApp } from 'vue'
import App from './App.vue'
import ClarityClient from 'kiu-clarity'

const app = createApp(App)
app.use(ClarityClient, { projectId: 'YOUR_PROJECT_ID', autoload: true })
app.mount('#app')

// En un componente (Options API)
export default {
  methods: {
    checkout() {
      this.$clarity.set('user_plan', 'premium')
      this.$clarity.event('checkout_completed')
    },
  },
}
```

## Funciones principales
- `load()`
  - Inyecta dinámicamente el script de Clarity y marca el cliente como listo.
- `setConsent({ ad, analytics })`
  - Configura el consentimiento por categoría (Consent API V2). Usa booleanos (`true` → granted, `false` → denied).
- `set(key, value)`
  - Envía metadata/variables personalizadas a Clarity.
- `event(name, data?)`
  - Dispara eventos personalizados con datos opcionales.
- `use(plugin)`
  - Registra plugins/middlewares. El plugin recibe una API pública: `{ load, set, event, setConsent }`.

## Masking y seguridad
- **Automático** para inputs sensibles:
  - `input[type="password"]` y `input[type="email"]` se marcan con `data-clarity-mask="true"`.
- **Selectores custom** desde la configuración:

```ts
const clarity = new ClarityClient({
  projectId: 'PID',
  maskSelectors: ['.secret', '[data-sensitive]'],
})
```

> El masking se aplica al inicializar el cliente y después de que el script de Clarity esté listo.

## Multi‑entorno
Puedes definir IDs por entorno y dejar que la librería elija según `environment` o `NODE_ENV` (`production`→`prod`, `staging`→`staging`, otro→`dev`).

```ts
const clarity = new ClarityClient({
  projects: {
    dev: 'CLARITY_PID_DEV',
    staging: 'CLARITY_PID_STG',
    prod: 'CLARITY_PID_PROD',
  },
  // opcional: forzar entorno (sino se usa NODE_ENV)
  environment: 'staging',
  autoload: true,
})
```

## Plugins / Middlewares
```ts
const clarity = new ClarityClient({ projectId: 'PID' })

clarity.use((client) => {
  client.event('plugin_loaded')
})
```

## Notas y buenas prácticas
- Consentimiento: si tu app requiere consentimiento explícito, inicia el cliente con `autoload: false`, pide el consentimiento al usuario y luego:

```ts
const clarity = new ClarityClient({ projectId: 'PID', autoload: false })
// Cuando el usuario da consentimiento
clarity.setConsent({ ad: true, analytics: true })
clarity.load()
```

- Debug mode: activa `debug: true` para ver logs de depuración en consola:

```ts
const clarity = new ClarityClient({ projectId: 'PID', debug: true })
```

## API de configuración (resumen)
- `projectId?: string`
- `projects?: { dev?: string; staging?: string; prod?: string }`
- `environment?: 'dev' | 'staging' | 'prod'`
- `autoload?: boolean` (default: `true`)
- `autoMask?: boolean` (default: `true`)
- `maskSelectors?: string[]`
- `debug?: boolean`

## Licencia
MIT
