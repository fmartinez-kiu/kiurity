import { ClarityConfig, ConsentFlags, EventData, ClarityPlugin, ClarityPublicAPI } from './types';
declare global {
    interface Window {
        clarity?: (...args: unknown[]) => void;
    }
}
export declare class ClarityClient implements ClarityPublicAPI {
    private readonly config;
    private readonly queue;
    private readonly plugins;
    private scriptInjected;
    private ready;
    private selectedProjectId?;
    constructor(config: ClarityConfig);
    static install(appOrVue: any, options?: ClarityConfig): void;
    load(): void;
    setConsent(flags: ConsentFlags): void;
    set(key: string, value: unknown): void;
    event(name: string, data?: EventData): void;
    use(plugin: ClarityPlugin): void;
    private isReady;
    private flushQueue;
    private emitClarity;
    private resolveProjectId;
    private applyMasking;
    private safeRunPlugin;
    private getPublicAPI;
    private debugLog;
}
