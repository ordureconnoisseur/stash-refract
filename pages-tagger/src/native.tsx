import React from "react";

export type NextFn = (...a: unknown[]) => React.ReactNode;

/* Stash's own list body, as its own element: what the error boundary falls
   back to, and what the door draws when the tagger's body cannot load. */
export const NativeList: React.FC<{ next: NextFn; args: unknown[] }> = ({ next, args }) => <>{next(...args)}</>;
