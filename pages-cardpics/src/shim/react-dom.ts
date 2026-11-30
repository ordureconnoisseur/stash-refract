/* Stash's ReactDOM, for the same reason as the React shim beside it. */
import type * as ReactDOMTypes from "react-dom";

interface PluginApiHost {
    PluginApi?: { ReactDOM?: typeof ReactDOMTypes };
}

const host = window as unknown as PluginApiHost;
const ReactDOM = host.PluginApi && host.PluginApi.ReactDOM;

if (!ReactDOM) {
    throw new Error("refract-cardpics: PluginApi.ReactDOM is not available");
}

const D = ReactDOM as typeof ReactDOMTypes;

export default D;

export const createPortal = D.createPortal;
export const flushSync = D.flushSync;
