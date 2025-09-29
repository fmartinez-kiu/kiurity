# kiurity

SDK TypeScript para integrar Microsoft Clarity en proyectos web y Vue 2/3. Incluye consentimiento (Consent API V2), masking configurable (enmascarado de datos sensibles), soporte multi‑entorno, envío de variables (`set`) y eventos (`event`), y plugin para Vue.

## Instalación

```bash
npm install kiurity
# o
yarn add kiurity
# o
pnpm add kiurity
```

## Compatibilidad de módulos
- ESM: `import ClarityClient from 'kiurity'`
- CommonJS: `const ClarityClient = require('kiurity').default`

## Uso rápido (sin framework)

```ts
import ClarityClient from 'kiurity'

const clarity = new ClarityClient({
  projectId: 'TU_PROJECT_ID',
  autoload: true
})

clarity.set('user_plan', 'premium')
clarity.event('checkout_completed', { amount: 250 })
```

---

## Vue 2: guía paso a paso

### 1) Registrar el plugin
```js
import Vue from 'vue'
import ClarityClient from 'kiurity'

Vue.use(ClarityClient, {
  projectId: 'TU_PROJECT_ID',
  autoload: true
})
```

### 2) Usar en componentes
```js
export default {
  methods: {
    finalizarCompra() {
      this.$clarity.set('user_plan', 'premium')
      this.$clarity.event('checkout_completed', { amount: 250 })
    }
  }
}
```

### 3) Consentimiento (opt‑in recomendado)
```js
import Vue from 'vue'
import ClarityClient from 'kiurity'

Vue.use(ClarityClient, { projectId: 'PID', autoload: false })

function onUserConsent(prefs) {
  // prefs: { advertising: boolean, analytics: boolean }
  const ad = !!prefs.advertising
  const analytics = !!prefs.analytics

  Vue.prototype.$clarity.setConsent({ ad, analytics })
  if (ad || analytics) Vue.prototype.$clarity.load()
}
```

### 4) Multi‑entorno
```js
Vue.use(ClarityClient, {
  projects: {
    dev: 'CLARITY_PID_DEV',
    staging: 'CLARITY_PID_STG',
    prod: 'CLARITY_PID_PROD'
  },
  // opcional: forzar entorno; si no, usa NODE_ENV
  environment: 'staging',
  autoload: true
})
```

### 5) Masking (enmascarado)
- Automático: `input[type="password"]`, `input[type="email"]`, y `[name*="email" i]`.
- Personalizado con `maskSelectors`:

```js
Vue.use(ClarityClient, {
  projectId: 'PID',
  maskSelectors: [
    '.datos-sensibles',
    '#tarjeta-credito',
    'input[name*="phone" i]',
    'input[type="tel"]',
    '[data-sensitive]',
    '.payment-form *'
  ]
})
```

- Marcado manual en tus plantillas:
```html
<input type="text" data-clarity-mask="true" />
<div data-clarity-mask="true">Contenido oculto para Clarity</div>
```

- Debug de masking:
```js
Vue.use(ClarityClient, { projectId: 'PID', debug: true })
```

---

## Vue 3: guía paso a paso

### 1) Registrar el plugin
```ts
import { createApp } from 'vue'
import App from './App.vue'
import ClarityClient from 'kiurity'

const app = createApp(App)
app.use(ClarityClient, { projectId: 'TU_PROJECT_ID', autoload: true })
app.mount('#app')
```

### 2) Usar en componentes (Options API)
```ts
export default {
  methods: {
    finalizarCompra() {
      this.$clarity.set('user_plan', 'premium')
      this.$clarity.event('checkout_completed', { amount: 250 })
    }
  }
}
```

### 3) Consentimiento (opt‑in)
```ts
app.use(ClarityClient, { projectId: 'PID', autoload: false })

function onUserConsent(prefs: { advertising: boolean; analytics: boolean }) {
  const ad = !!prefs.advertising
  const analytics = !!prefs.analytics
  app.config.globalProperties.$clarity.setConsent({ ad, analytics })
  if (ad || analytics) app.config.globalProperties.$clarity.load()
}
```

### 4) Multi‑entorno
```ts
app.use(ClarityClient, {
  projects: {
    dev: 'CLARITY_PID_DEV',
    staging: 'CLARITY_PID_STG',
    prod: 'CLARITY_PID_PROD'
  },
  autoload: true
})
```

### 5) Masking
```ts
app.use(ClarityClient, {
  projectId: 'PID',
  maskSelectors: ['.secret', '[data-sensitive]', 'input[name*="phone" i]'],
  debug: true
})
```

---

## `set(key, value)` y `event(name, data?)`

### set
- Guarda variables personalizadas para segmentar/filtrar.
- Tipos: string, number, boolean (si enviás objetos, serializá a string).

```js
this.$clarity.set('user_plan', 'premium')
this.$clarity.set('trial_user', true)
this.$clarity.set('cart_value', 129.99)
this.$clarity.set('checkout_meta', JSON.stringify({ step: 2 }))
```

### event
- Registra un evento de negocio con propiedades opcionales.

```js
this.$clarity.event('checkout_started')
this.$clarity.event('checkout_completed', { amount: 250, items_count: 3 })
```

Buenas prácticas: claves en `snake_case`, valores no sensibles y concisos.

---

## Consentimiento (Consent API v2)
- Categorías soportadas: `ad` y `analytics`.
- `true` → granted, `false|undefined` → denied.
- La librería envía `consentv2` (detalle) y `consent` (estado general).

Patrón recomendado (opt‑in):
```js
Vue.use(ClarityClient, { projectId: 'PID', autoload: false })

function onSavePreferences(prefs) {
  const ad = !!prefs.advertising
  const analytics = !!prefs.analytics
  Vue.prototype.$clarity.setConsent({ ad, analytics })
  if (ad || analytics) Vue.prototype.$clarity.load()
}
```

---

## Ejemplo completo (multi‑entorno + consentimiento + masking)

### Vue 2
```js
import Vue from 'vue'
import ClarityClient from 'kiurity'

Vue.use(ClarityClient, {
  projects: {
    dev: 'CLARITY_DEV',
    staging: 'CLARITY_STG',
    prod: 'CLARITY_PROD'
  },
  autoload: false,
  maskSelectors: [
    'input[type="tel"]',
    'input[name*="phone" i]',
    '#cc-number',
    '.payment-form *',
    '[data-sensitive]'
  ],
  debug: true
})

function onUserConsent(prefs) {
  const ad = !!prefs.advertising
  const analytics = !!prefs.analytics
  Vue.prototype.$clarity.setConsent({ ad, analytics })
  if (ad || analytics) {
    Vue.prototype.$clarity.load()
    Vue.prototype.$clarity.set('user_plan', 'premium')
    Vue.prototype.$clarity.event('checkout_started')
  }
}
```

### Vue 3
```ts
import { createApp } from 'vue'
import App from './App.vue'
import ClarityClient from 'kiurity'

const app = createApp(App)
app.use(ClarityClient, {
  projects: {
    dev: 'CLARITY_DEV',
    staging: 'CLARITY_STG',
    prod: 'CLARITY_PROD'
  },
  autoload: false,
  maskSelectors: ['.secret', '[data-sensitive]', '.payment-form *'],
  debug: true
})

function onUserConsent(prefs: { advertising: boolean; analytics: boolean }) {
  const ad = !!prefs.advertising
  const analytics = !!prefs.analytics
  const c = app.config.globalProperties.$clarity
  c.setConsent({ ad, analytics })
  if (ad || analytics) {
    c.load()
    c.set('ab_variant', 'B')
    c.event('signup_submitted', { method: 'google' })
  }
}

app.mount('#app')
```

---

## Troubleshooting
- Activá `debug: true` para ver logs (`[kiu-clarity] ...`).
- Verificá que el `projectId`/`projects` sean correctos y que no haya bloqueadores (adblock/CSP).
- Las llamadas se encolan si Clarity aún no cargó; no necesitás “esperar”.
- El masking solo afecta el DOM; no envíes PII por `set/event`.

## Licencia
MIT
