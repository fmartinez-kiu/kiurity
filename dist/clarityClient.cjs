"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClarityClient = void 0;
function mapNodeEnvToEnvironment(nodeEnv) {
    if (nodeEnv === 'production')
        return 'prod';
    if (nodeEnv === 'staging')
        return 'staging';
    return 'dev';
}
function booleanToConsent(value) {
    return value ? 'granted' : 'denied';
}
class ClarityClient {
    constructor(config) {
        this.queue = [];
        this.plugins = [];
        this.scriptInjected = false;
        this.ready = false;
        this.config = Object.assign({ autoload: true }, config);
        this.selectedProjectId = this.resolveProjectId();
        if (this.config.debug)
            this.debugLog('config', this.config, { selectedProjectId: this.selectedProjectId });
        if (this.config.autoMask !== false) {
            this.applyMasking();
            if (typeof document !== 'undefined') {
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', () => this.applyMasking(), { once: true });
                }
            }
        }
        if (this.config.autoload) {
            try {
                this.load();
            }
            catch (_a) {
                // no-op
            }
        }
    }
    static install(appOrVue, options = {}) {
        const client = new ClarityClient(options);
        // Vue 3: app.use
        if (appOrVue && appOrVue.config && appOrVue.config.globalProperties) {
            appOrVue.config.globalProperties.$clarity = client;
        }
        else if (appOrVue && appOrVue.prototype) {
            // Vue 2: Vue.use
            appOrVue.prototype.$clarity = client;
        }
    }
    load() {
        if (typeof window === 'undefined' || typeof document === 'undefined') {
            this.debugLog('load.skip', 'Entorno sin window/document');
            return;
        }
        if (!this.selectedProjectId) {
            this.debugLog('load.error', 'No se pudo resolver un projectId. Proporcione config.projectId o config.projects.');
            return;
        }
        if (this.scriptInjected) {
            this.debugLog('load.skip', 'Script ya inyectado');
            return;
        }
        if (!window.clarity) {
            const clarityQueue = [];
            const clarityStub = (...args) => {
                ;
                clarityStub.q = clarityStub.q || [];
                clarityStub.q.push(args);
            };
            clarityStub.q = clarityQueue;
            window.clarity = clarityStub;
        }
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.clarity.ms/tag/${this.selectedProjectId}`;
        script.onload = () => {
            this.ready = true;
            this.debugLog('load.ready', 'Clarity cargado');
            this.flushQueue();
            this.applyMasking();
            this.plugins.forEach((plugin) => this.safeRunPlugin(plugin));
        };
        script.onerror = () => {
            this.debugLog('load.error', 'Fallo al cargar el script de Clarity');
        };
        const firstScript = document.getElementsByTagName('script')[0];
        if (firstScript && firstScript.parentNode) {
            firstScript.parentNode.insertBefore(script, firstScript);
        }
        else {
            document.head.appendChild(script);
        }
        this.scriptInjected = true;
        this.debugLog('load.injected', { projectId: this.selectedProjectId });
    }
    setConsent(flags) {
        const ad = booleanToConsent(flags.ad);
        const analytics = booleanToConsent(flags.analytics);
        const call = () => {
            // Consent API V2
            this.emitClarity('consentv2', { ad, analytics });
            // Compatibilidad: estado agregado
            const overall = ad === 'granted' && analytics === 'granted' ? 'granted' : 'denied';
            this.emitClarity('consent', overall);
            this.debugLog('consent.sent', { ad, analytics, overall });
        };
        if (!this.isReady()) {
            this.queue.push({ kind: 'consent', args: [flags] });
            this.debugLog('consent.queued', flags);
            return;
        }
        call();
    }
    set(key, value) {
        const doSet = () => {
            this.emitClarity('set', key, value);
            this.debugLog('set.sent', { key, value });
        };
        if (!this.isReady()) {
            this.queue.push({ kind: 'set', args: [key, value] });
            this.debugLog('set.queued', { key, value });
            return;
        }
        doSet();
    }
    event(name, data) {
        const doEvent = () => {
            if (data && Object.keys(data).length > 0) {
                this.emitClarity('event', name, data);
            }
            else {
                this.emitClarity('event', name);
            }
            this.debugLog('event.sent', { name, data });
        };
        if (!this.isReady()) {
            this.queue.push({ kind: 'event', args: [name, data] });
            this.debugLog('event.queued', { name, data });
            return;
        }
        doEvent();
    }
    use(plugin) {
        this.plugins.push(plugin);
        this.debugLog('plugin.registered');
        if (this.isReady()) {
            this.safeRunPlugin(plugin);
        }
    }
    // Helpers
    isReady() {
        return this.ready && typeof window !== 'undefined' && typeof window.clarity === 'function';
    }
    flushQueue() {
        if (!this.isReady())
            return;
        while (this.queue.length > 0) {
            const item = this.queue.shift();
            if (item.kind === 'set') {
                const [key, value] = item.args;
                this.set(key, value);
            }
            else if (item.kind === 'event') {
                const [name, data] = item.args;
                this.event(name, data);
            }
            else if (item.kind === 'consent') {
                const [flags] = item.args;
                this.setConsent(flags);
            }
        }
    }
    emitClarity(...args) {
        if (typeof window !== 'undefined' && typeof window.clarity === 'function') {
            try {
                window.clarity(...args);
            }
            catch (err) {
                this.debugLog('emit.error', err);
            }
        }
        else {
            this.debugLog('emit.skip', 'clarity no disponible');
        }
    }
    resolveProjectId() {
        var _a;
        if (this.config.projectId)
            return this.config.projectId;
        const { projects, environment } = this.config;
        if (!projects)
            return undefined;
        const env = environment || mapNodeEnvToEnvironment(typeof process !== 'undefined' ? (_a = process.env) === null || _a === void 0 ? void 0 : _a.NODE_ENV : undefined);
        if (env === 'prod')
            return projects.prod;
        if (env === 'staging')
            return projects.staging;
        return projects.dev;
    }
    applyMasking() {
        if (typeof document === 'undefined')
            return;
        try {
            const pwdNodes = document.querySelectorAll('input[type="password"]');
            pwdNodes.forEach((el) => el.setAttribute('data-clarity-mask', 'true'));
            const emailNodes = document.querySelectorAll('input[type="email"], [name*="email" i]');
            emailNodes.forEach((el) => el.setAttribute('data-clarity-mask', 'true'));
        }
        catch (e) {
            this.debugLog('mask.error', e);
        }
        if (Array.isArray(this.config.maskSelectors)) {
            for (const selector of this.config.maskSelectors) {
                try {
                    const nodes = document.querySelectorAll(selector);
                    nodes.forEach((el) => el.setAttribute('data-clarity-mask', 'true'));
                }
                catch (e) {
                    this.debugLog('mask.selector.error', { selector, error: e });
                }
            }
        }
    }
    safeRunPlugin(plugin) {
        try {
            plugin(this.getPublicAPI());
            this.debugLog('plugin.ran');
        }
        catch (e) {
            this.debugLog('plugin.error', e);
        }
    }
    getPublicAPI() {
        return {
            load: this.load.bind(this),
            setConsent: this.setConsent.bind(this),
            set: this.set.bind(this),
            event: this.event.bind(this),
        };
    }
    debugLog(tag, details, extra) {
        if (!this.config.debug)
            return;
        try {
            console.debug(`[kiu-clarity] ${tag}`, details !== null && details !== void 0 ? details : '', extra !== null && extra !== void 0 ? extra : '');
        }
        catch (_a) {
            // no-op
        }
    }
}
exports.ClarityClient = ClarityClient;
