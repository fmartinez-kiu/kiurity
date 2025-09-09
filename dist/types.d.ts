export type Environment = 'dev' | 'staging' | 'prod';
export interface ClarityProjects {
    dev?: string;
    staging?: string;
    prod?: string;
}
export interface ConsentFlags {
    ad?: boolean;
    analytics?: boolean;
}
export interface ClarityConfig {
    projectId?: string;
    projects?: ClarityProjects;
    environment?: Environment;
    autoMask?: boolean;
    maskSelectors?: string[];
    debug?: boolean;
    autoload?: boolean;
}
export type EventData = Record<string, unknown>;
export interface ClarityPublicAPI {
    load(): void;
    setConsent(flags: ConsentFlags): void;
    set(key: string, value: unknown): void;
    event(name: string, data?: EventData): void;
}
export type ClarityPlugin = (client: ClarityPublicAPI) => void;
