/*
   The one React instance.

   Stash hands plugins its own React on window.PluginApi.React. Bundling a
   second copy would install a second hook dispatcher, and every hook in
   this bundle would throw "invalid hook call" the moment it rendered
   inside Stash's tree. So "react" is aliased to this file at build time
   (vite.config.ts) while TypeScript still resolves the real @types/react,
   which keeps the types honest and the runtime single.

   Named exports are enumerated rather than re-exported wholesale because
   an IIFE bundle has no live binding to reach through; each name is read
   once at load, after Stash has published PluginApi.
*/
import type * as ReactTypes from "react";

interface PluginApiHost {
    PluginApi?: { React?: typeof ReactTypes };
}

const host = window as unknown as PluginApiHost;
const React = host.PluginApi && host.PluginApi.React;

if (!React) {
    throw new Error("refract-cardpics: PluginApi.React is not available");
}

const R = React as typeof ReactTypes;

export default R;

export const createElement = R.createElement;
export const cloneElement = R.cloneElement;
export const Fragment = R.Fragment;
export const Component = R.Component;
export const memo = R.memo;
export const forwardRef = R.forwardRef;
export const createContext = R.createContext;
export const useState = R.useState;
export const useEffect = R.useEffect;
export const useLayoutEffect = R.useLayoutEffect;
export const useMemo = R.useMemo;
export const useCallback = R.useCallback;
export const useRef = R.useRef;
export const useContext = R.useContext;
export const useReducer = R.useReducer;
export const isValidElement = R.isValidElement;
export const Children = R.Children;
