import type React from "react";
import { useEffect, useState } from "react";
import { editOpensStashForm } from "../settings";
import type { PerformerData } from "./types";

/*
   Refract's own Edit page lives in the create bundle (pages-create,
   create/EditPage.tsx), beside the New performer page whose form it
   shares, and is published there as window.RefractPerformerEdit. This
   route only decides when to draw it.

   Edit opens it unless the author chose Stash's form ("Edit opens" in
   Refract's settings), or the create bundle is not there to draw it, in
   which case Edit hands over to Stash's form as it always did.
*/

export interface PerformerEditProps {
    performer: PerformerData;
    onClose: () => void;
    onUseStashForm: () => void;
    tiles?: React.ReactNode;
}

interface PerformerEditApi {
    version: number;
    EditPage: React.ComponentType<PerformerEditProps>;
}

export function performerEditApi(): PerformerEditApi | null {
    const api = (window as unknown as { RefractPerformerEdit?: PerformerEditApi }).RefractPerformerEdit;
    return api && typeof api.EditPage === "function" ? api : null;
}

/* Whether Edit opens Refract's page: read on every call, so the setting
   takes effect on the next press with no reload. */
export function ownEditOn(): boolean {
    return !editOpensStashForm() && !!performerEditApi();
}

/* The same answer as a render input: true once the create bundle has
   published the page (it may load after this one) and while the setting
   asks for it. */
export function useOwnEditOn(): boolean {
    const [, setSeen] = useState(0);
    useEffect(() => {
        if (performerEditApi()) return undefined;
        const on = () => setSeen((n) => n + 1);
        window.addEventListener("refract:performer-edit-ready", on);
        return () => window.removeEventListener("refract:performer-edit-ready", on);
    }, []);
    return ownEditOn();
}
