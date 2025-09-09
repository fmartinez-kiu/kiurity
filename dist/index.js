import { ClarityClient } from './clarityClient';
export { ClarityClient } from './clarityClient';
export * from './types';
export { ClarityClient as default } from './clarityClient';
export function install(appOrVue, options) {
    ClarityClient.install(appOrVue, options);
}
