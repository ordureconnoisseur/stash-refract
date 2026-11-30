import React, { useEffect, useRef } from "react";

/*
   The slot under the page card where the card pictures tiles go.

   The tiles and the sheet they open live in their own bundle
   (pages-cardpics), which Stash's own performer page uses too, so there
   is one implementation of each whichever page is drawn. This is only
   the place: an empty element React owns and never fills, handed to
   that bundle's mountTiles. If the bundle loads after this page renders,
   the slot waits for its ready event.
*/

interface Handle {
    update(o: { pid: string; image?: string | null }): void;
    unmount(): void;
}

interface CardPicturesApi {
    mountTiles(el: Element, o: { pid: string; image?: string | null }): Handle;
}

function cardPictures(): CardPicturesApi | null {
    const api = (window as unknown as { RefractCardPictures?: CardPicturesApi }).RefractCardPictures;
    return api && typeof api.mountTiles === "function" ? api : null;
}

export const CardPicturesSlot: React.FC<{ pid: string; image?: string | null }> = ({ pid, image }) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const handle = useRef<Handle | null>(null);
    const props = useRef({ pid, image });
    props.current = { pid, image };

    useEffect(() => {
        const mount = () => {
            const el = ref.current;
            const api = cardPictures();
            if (!el || !api || handle.current) return;
            try {
                handle.current = api.mountTiles(el, props.current);
            } catch {
                handle.current = null;
            }
        };
        mount();
        const onReady = () => mount();
        window.addEventListener("refract:card-pictures-ready", onReady);
        return () => {
            window.removeEventListener("refract:card-pictures-ready", onReady);
            if (handle.current) handle.current.unmount();
            handle.current = null;
        };
    }, []);

    useEffect(() => {
        if (handle.current) handle.current.update({ pid, image });
    }, [pid, image]);

    return <div className="refract-pr-cardpics" ref={ref} />;
};
