import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshIcon } from "./icons";
import { realImage } from "./format";
import { stashComponent } from "../plugin-api";
import type { GroupData } from "./types";

/*
   The sleeve.

   A group is a release, and the thing that identifies a release is its
   cover. Stash draws both covers at once, 102.7px each, inside a 280px
   plate with a flip control that swaps which one is called "active" while
   both stay on screen; measured on the fixture at 1600 that is two
   thumbnails and a button whose effect is invisible.

   So the covers become one object with two faces. The front fills the
   plate; the flip turns it over. That is not a new idea in this theme,
   it is the card back (DESIGN_SYSTEM section 8, settled), and it is
   literally what a sleeve is.

   The turn is the theme's faked flip and for the same reason: the plate
   clips its corners, `overflow: hidden` forces `transform-style: flat`,
   and a real two-sided rotation is therefore impossible. Turn to the
   edge, swap the face, finish the turn. Both faces rest at rotateY(0).
   Under `prefers-reduced-motion` the two phases collapse to one swap,
   which is a defined behaviour rather than a disabled control (P5).

   Nothing here reimplements the lightbox: the active face is wrapped in
   Stash's own `LightboxLink` carrying both covers, so clicking the
   sleeve opens Stash's viewer at the face you are looking at, exactly as
   it does on Stash's page.
*/

interface LightboxImage {
    paths: { thumbnail: string; image: string };
}

/* Half the turn. --dur-slow is 0.4s and this is the same 200ms the card
   back uses for each phase, in JS because the swap is a state change and
   CSS cannot make one. */
const HALF_TURN_MS = 200;

function prefersReducedMotion(): boolean {
    try {
        return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
        return false;
    }
}

export const Sleeve: React.FC<{ group: GroupData }> = ({ group }) => {
    const front = realImage(group.front_image_path);
    const back = realImage(group.back_image_path);
    const [face, setFace] = useState<"front" | "back">("front");
    const [turning, setTurning] = useState(false);
    const timers = useRef<number[]>([]);

    useEffect(() => {
        return () => {
            timers.current.forEach((t) => window.clearTimeout(t));
            timers.current = [];
        };
    }, []);

    /* A group whose back cover is removed while the page is open would
       otherwise be left showing a face that no longer exists. */
    useEffect(() => {
        if (!back && face === "back") setFace("front");
    }, [back, face]);

    const flip = useCallback(() => {
        if (!back) return;
        if (prefersReducedMotion()) {
            setFace((f) => (f === "front" ? "back" : "front"));
            return;
        }
        setTurning(true);
        timers.current.push(
            window.setTimeout(() => setFace((f) => (f === "front" ? "back" : "front")), HALF_TURN_MS)
        );
        timers.current.push(window.setTimeout(() => setTurning(false), HALF_TURN_MS + 20));
    }, [back]);

    const LightboxLink = stashComponent<{
        images?: LightboxImage[];
        index?: number;
        children?: React.ReactNode;
    }>("LightboxLink");

    /* Stash's own list, in Stash's own order: front then back, with a
       placeholder front left out entirely. */
    const images: LightboxImage[] = [];
    if (front) images.push({ paths: { thumbnail: front, image: front } });
    if (back) images.push({ paths: { thumbnail: back, image: back } });

    if (!front && !back) return null;

    const src = face === "back" && back ? back : front || back!;
    const index = face === "back" && back ? images.length - 1 : 0;

    const plate = (
        <div
            className={
                "refract-gr-sleeve-plate" +
                (turning ? " is-turning" : "") +
                (face === "back" ? " is-back" : "")
            }
        >
            <img
                className="refract-gr-sleeve-face"
                src={src}
                alt={face === "back" ? "Back cover" : "Front cover"}
            />
        </div>
    );

    return (
        <div className="refract-gr-sleeve">
            {LightboxLink ? (
                <LightboxLink images={images} index={index}>
                    {plate}
                </LightboxLink>
            ) : (
                plate
            )}
            {back && front ? (
                <button
                    type="button"
                    className="refract-gr-sleeve-flip"
                    onClick={flip}
                    aria-pressed={face === "back"}
                    /* The word in the button is "Back", which under the
                       picture is enough and away from it is not: on its
                       own, beside a circular arrow, it reads as "go
                       back". The name says what it turns over, and it
                       still contains the visible word, which is what
                       lets someone say "back" to a voice control and hit
                       this button (WCAG 2.5.3).

                       NO TITLE BESIDE IT. The control used to carry
                       "Show the back cover" as a tooltip, and with the
                       name saying that too, Chrome reported the same
                       string as the accessible name AND the accessible
                       description: a screen reader says it twice. The
                       name is the one of the two that everybody gets,
                       and with the flip back under the picture the
                       picture is the tooltip. */
                    aria-label={face === "back" ? "Show front cover" : "Show back cover"}
                >
                    <RefreshIcon />
                    <span>{face === "back" ? "Front" : "Back"}</span>
                </button>
            ) : null}
        </div>
    );
};
