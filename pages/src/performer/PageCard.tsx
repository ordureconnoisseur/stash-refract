import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";
import { observeDeferred } from "../deferredResize";
import { stashComponent } from "../plugin-api";
import {
    preloadPhoto,
    prefersReducedMotion,
    useBackPhoto,
    useMounted,
} from "./backPhoto";
import { portraitPath } from "./format";
import { PhotoFlipIcon } from "./icons";
import type { PerformerData } from "./types";

/*
   The header card IS the grid card.

   Rather than drawing a look-alike, the band renders Stash's own
   PerformerCard from the component registry. Everything the theme and
   the customiser do to a performer card then applies here unchanged and
   by construction: the tier frame, the playing-card layout, the neon
   stat strip, every refract-pc-hide-* body class, the tilt, the card's
   own flip to its dossier, and any third-party patch on PerformerCard or
   its five sub-points. There is no second implementation to keep in
   step, which is the whole argument for owning the page rather than
   patching it.

   cardWidth is measured from the slot rather than assumed, because the
   slot is a grid track that changes at every breakpoint and GridCard
   takes a number, not a length.

   TWO THINGS THE CARD DOES NOT BRING WITH IT, and both are built here.

   1. The photo flip. The 1.24 page turns the portrait over onto a SECOND
      PICTURE, and the card's own flip turns onto its dossier, which is a
      different thing that stays as it is. So the page carries both: an
      always-visible tab at the picture's right edge for the photo, and
      the card's hover tab for the dossier, 44px below it. See the turn
      below and the rail note in pages.css.

   2. The lightbox. PerformerCard wraps itself in a GridCard whose whole
      surface links to /performers/:id, so the portrait's click is the
      card's self-link and Stash's lightbox never opens. The picture is
      the one thing on this page you click to see larger, so the click is
      taken back: Stash's own LightboxLink is rendered over the card,
      pointer-transparent, and a capture-phase handler on the slot turns
      a pointer click on the picture into a click on that button. Stash's
      component owns the lightbox; this owns nothing but which element
      the click reaches (P4, and the same forwarding the 1.24 page's
      stage does from its front copy).
*/

/* The two phases of the turn, and the hidden frame between them. Copied
   from refract.js's card flip so the page and the grid turn alike: spin
   to the edge (-90deg, where the picture foreshortens to an invisible
   line), swap the picture at that hidden midpoint, teleport across to
   the mirror edge with transitions off, then finish the turn to face-on.
   Both faces come to rest at rotateY(0), so nothing is ever mirrored. */
const PHASE_OUT_MS = 235;
const PHASE_IN_MS = 250;

/*
   Stash's own card breakpoint, quoted from `ScreenUtils.isMobile`
   (`utils/screen.ts` on v0.31.1). GridCard applies the width it was
   handed only when this query does NOT match, and it samples the query
   at render time: nothing in Stash re-renders a card when the viewport
   crosses it.

   That is what made a width reached by WIDENING the window different
   from the same width loaded cold. Measured on 513 going 390 to 600: at
   390 the query matches, so the card carried no inline width and the
   theme's phone rule filled the 200px slot; on the way up to 600 the
   query stopped matching, no render followed, the mobile branch's empty
   style stayed, and Stash's card fell back to its stock 280 inside a 200
   slot, 80px wider than the frame it sits in and 120px taller than the
   cold load, pushing the whole head down with it.

   This page owns when that card renders, so it subscribes to the query
   the card samples and hands the width across the same boundary Stash
   honours it on. Below the breakpoint the card sizes itself, which is
   what Stash means by ignoring the number.
*/
const CARD_MOBILE_QUERY = "only screen and (max-width: 576px)";

function useStashCardMobile(): boolean {
    const read = () =>
        typeof window.matchMedia === "function"
            ? window.matchMedia(CARD_MOBILE_QUERY).matches
            : false;
    const [isMobile, setIsMobile] = useState(read);

    useEffect(() => {
        if (typeof window.matchMedia !== "function") return undefined;
        const mql = window.matchMedia(CARD_MOBILE_QUERY);
        const onChange = () => setIsMobile(mql.matches);
        /* The first render read the query before the effect ran, and a
           resize can land between the two. */
        onChange();
        /* Safari before 14 has only the deprecated pair, and Stash still
           supports it. */
        if (typeof mql.addEventListener === "function") {
            mql.addEventListener("change", onChange);
            return () => mql.removeEventListener("change", onChange);
        }
        mql.addListener(onChange);
        return () => mql.removeListener(onChange);
    }, []);

    return isMobile;
}

type Phase = "" | "out" | "mid" | "in";

export const PageCard: React.FC<{ performer: PerformerData }> = ({ performer }) => {
    const slotRef = useRef<HTMLDivElement | null>(null);
    const [width, setWidth] = useState<number | undefined>(undefined);
    const cardMobile = useStashCardMobile();

    useEffect(() => {
        const el = slotRef.current;
        if (!el) return undefined;
        const measure = () => {
            const w = Math.round(el.getBoundingClientRect().width);
            if (w > 0) setWidth((prev) => (prev === w ? prev : w));
        };
        measure();
        return observeDeferred(el, measure);
    }, []);

    const Card = stashComponent<{ performer: PerformerData; cardWidth?: number }>(
        "PerformerCard"
    );
    const LightboxLink = stashComponent<{
        images?: Array<{ paths: { thumbnail?: string | null; image?: string | null } }>;
        children?: React.ReactNode;
    }>("LightboxLink");

    /* A performer Stash is answering with its shared silhouette has no
       picture, so there is nothing to enlarge and nothing to turn over.
       The 1.24 page draws neither control there either: Stash renders no
       header image at all, so its stage is never built. */
    const portrait = portraitPath(performer.image_path);

    const [face, setFace] = useState<"front" | "back">("front");
    const [phase, setPhase] = useState<Phase>("");
    /* The query is armed by going near the tab, not by mounting. */
    const [armed, setArmed] = useState(false);
    /* A click that arrived before the answer did. */
    const [queued, setQueued] = useState(false);
    const mounted = useMounted();
    const back = useBackPhoto(performer, armed);

    /* The picture the card paints. PerformerCard reads `image_path` in
       exactly one place (PerformerCard.Image on v0.31.1), so handing it
       a performer whose image_path is the back photo turns the picture
       over inside the card's own frame, at the card's own crop, with
       every other thing on the card untouched. Memoised on the URL: a
       fresh object every render would re-render the card for nothing. */
    const shown = useMemo(
        () =>
            face === "back" && back.url && back.url !== performer.image_path
                ? { ...performer, image_path: back.url }
                : performer,
        [performer, face, back.url]
    );

    /* A stored card crop (`refract_front`, and the back's own inside
       `refract_back`) is drawn by refract.js onto Stash's card <img>, as
       that img's style, on every card in the app. This card changes which
       picture the img holds and which face the slot says it is, so it asks
       for the face to be drawn here, after the DOM has the new picture and
       before the browser paints it, rather than a frame later. It hands
       over this performer's custom fields too: the page already has them,
       so this card never waits on refract.js's boot answer, and a back's
       own crop is not in that answer at all. */
    const fields = performer.custom_fields;
    useLayoutEffect(() => {
        const slot = slotRef.current;
        const api = (window as unknown as {
            __refractCardPictures?: { paint?: (root: Element, cf?: unknown) => void };
        }).__refractCardPictures;
        if (!slot || !api || typeof api.paint !== "function") return;
        try {
            api.paint(slot, fields && typeof fields === "object" ? fields : undefined);
        } catch {
            /* the card is drawn as Stash draws it */
        }
    }, [face, shown, fields]);

    /* Where the two extra controls live: INSIDE Stash's card element.

       The card is scaled at rest and tilted on hover (the theme's card
       physics), so anything positioned in the slot beside it drifts out
       of register with the picture the moment the pointer arrives:
       measured, the card paints 348.9 x 522.3 in a 340 x 509 slot at
       rest and 362.5 x 542.7 under the pointer. A child of the card
       scales and tilts with it for free, which is where the theme puts
       its own flip tab and why.

       Appending to this element is the established pattern rather than a
       new risk: refract.js already appends the flip tab, the dossier,
       the name banner, the tier label, the tilt glare and the heart
       layer to it, and React reconciles only the children it rendered
       itself. A portal keeps these two ours, so they are reconciled
       normally and go away with the page. */
    const [cardEl, setCardEl] = useState<HTMLElement | null>(null);
    useLayoutEffect(() => {
        const slot = slotRef.current;
        const el = slot
            ? (slot.querySelector(".performer-card") as HTMLElement | null)
            : null;
        setCardEl((prev) => (prev === el ? prev : el));
    });

    const start = useCallback(
        (toBack: boolean) => {
            /* Someone who has asked the OS for less motion gets the face,
               not the turn. The state change still happens, instantly:
               the flip is feedback, not decoration. */
            if (prefersReducedMotion()) {
                setFace(toBack ? "back" : "front");
                return;
            }
            setPhase("out");
        },
        []
    );

    const turn = useCallback(() => {
        if (phase) return;
        const toBack = face === "front";
        if (!toBack) {
            start(false);
            return;
        }
        /* Going to the back for the first time: arm the query if it has
           not been armed, and wait for the picture to be in cache before
           the turn starts. */
        if (!back.resolved) {
            setArmed(true);
            setQueued(true);
            return;
        }
        preloadPhoto(back.url).then(() => {
            if (mounted.current) start(true);
        });
    }, [phase, face, back.resolved, back.url, start, mounted]);

    /*
       The click that outran the query.

       The flag is cleared INSIDE the callback rather than before the
       wait, and that ordering is the whole of it: clearing it first
       re-runs this effect with `queued` false, whose cleanup cancels the
       wait that is still in flight, so the turn never starts and the tab
       reads as a control that ignores its first click. Measured exactly
       that way: the first real click on a cold page did nothing and the
       second one turned the picture.
    */
    useEffect(() => {
        if (!queued || !back.resolved) return undefined;
        let live = true;
        preloadPhoto(back.url).then(() => {
            if (!live || !mounted.current) return;
            setQueued(false);
            start(true);
        });
        return () => {
            live = false;
        };
    }, [queued, back.resolved, back.url, start, mounted]);

    /* Phase one ends by swapping the picture at the hidden edge; phase
       two ends by taking the transform off again. */
    useEffect(() => {
        if (phase === "out") {
            const t = window.setTimeout(() => {
                setFace((f) => (f === "front" ? "back" : "front"));
                setPhase("mid");
            }, PHASE_OUT_MS);
            return () => window.clearTimeout(t);
        }
        if (phase === "in") {
            const t = window.setTimeout(() => setPhase(""), PHASE_IN_MS);
            return () => window.clearTimeout(t);
        }
        return undefined;
    }, [phase]);

    /* The teleport. At the mirror edge the transition is off, and the
       90deg value has to be COMMITTED before the ease-out is armed or
       the browser interpolates from the old -90deg and the turn reads as
       a bounce. Reading a layout property is what commits it; this is
       refract.js's `void card.offsetWidth` in the one place React gives
       us to put it, between the DOM write and the paint. */
    useLayoutEffect(() => {
        if (phase !== "mid") return;
        const slot = slotRef.current;
        const picture = slot
            ? (slot.querySelector(".thumbnail-section") as HTMLElement | null)
            : null;
        if (picture) void picture.offsetWidth;
        setPhase("in");
    }, [phase]);

    /* Stash's lightbox, on Stash's own terms: the same one-image list
       Performer.tsx builds for its own LightboxLink, so the picture that
       opens is the master image rather than a card thumbnail. */
    const lightboxImages = useMemo(
        () => (portrait ? [{ paths: { thumbnail: portrait, image: portrait } }] : []),
        [portrait]
    );

    const lightboxRef = useRef<HTMLDivElement | null>(null);
    /* LightboxLink renders Stash's own react-bootstrap Button and takes
       no props of ours, so the one thing this has to do to the rendered
       node it does here: the button is pointer-transparent and is not
       the pointer's route to the lightbox, but it IS the keyboard's, so
       it stays in the tab order and keeps its accessible name. */
    const openLightbox = useCallback(() => {
        const host = lightboxRef.current;
        const btn = host ? host.querySelector("button") : null;
        if (btn) (btn as HTMLButtonElement).click();
    }, []);

    /*
       The picture's click, taken back from the card's self-link.

       Capture phase on our own slot, which React runs from the root
       before the event reaches the anchor, so preventDefault here stops
       the navigation the browser would otherwise perform after
       propagation finishes.

       It takes the click only when it is unambiguously the picture: any
       button (the favourite heart, either flip tab), any other link (the
       chin's country, the count popovers) and the chin itself are left
       alone, and so is the back photo, which the 1.24 page's stage also
       leaves inert, and the dossier face, where the picture is not on
       screen at all.

       AND ONLY THE PICTURE ITSELF. Being somewhere inside the thumbnail
       section is not the same test: Stash's GridCard wraps the image in
       the card's own self-link, so the chain from the image reads IMG,
       then the anchor, then `.thumbnail-section`. A keyboard Enter on
       that anchor synthesises a click whose target is the ANCHOR, which
       was inside the section and so was taken too, and the card's first
       tab stop opened the lightbox instead of navigating. The pointer
       lands on the image, or on the section's own 1px frame around it;
       the anchor as a target means the keyboard, and the keyboard's
       Enter on a link belongs to the link.
    */
    const onCardClickCapture = useCallback(
        (e: React.MouseEvent) => {
            if (!portrait || face !== "front" || phase) return;
            const t = e.target as HTMLElement | null;
            if (!t || typeof t.closest !== "function") return;
            if (t.closest("button, .card-section, .card-popovers, .refract-card-back")) return;
            const card = t.closest(".performer-card");
            if (card && card.classList.contains("refract-show-back")) return;
            const picture = t.closest(".thumbnail-section");
            if (!picture) return;
            if (t !== picture && t.tagName !== "IMG") return;
            e.preventDefault();
            e.stopPropagation();
            openLightbox();
        },
        [portrait, face, phase, openLightbox]
    );

    const label = face === "back" ? "Show front photo" : "Show back photo";

    const extras =
        cardEl && portrait
            ? createPortal(
                  <>
                      {LightboxLink && lightboxImages.length ? (
                          <div className="refract-pr-lightbox" ref={lightboxRef}>
                              <LightboxLink images={lightboxImages}>
                                  <span className="refract-pr-lightbox-label">
                                      View the photo at full size
                                  </span>
                              </LightboxLink>
                          </div>
                      ) : null}
                      <button
                          type="button"
                          className="refract-pr-pp-flip"
                          title={label}
                          aria-label={label}
                          onPointerEnter={() => setArmed(true)}
                          onFocus={() => setArmed(true)}
                          onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              turn();
                          }}
                      >
                          <PhotoFlipIcon />
                      </button>
                  </>,
                  cardEl
              )
            : null;

    const phaseClass = phase ? " is-turn-" + phase : "";

    return (
        <div
            className={
                "refract-pr-card" +
                phaseClass +
                (face === "back" ? " is-back" : "") +
                /* The rail only has two tabs when there is a picture to
                   turn. On a performer with none (775 here) the photo tab
                   is not drawn, and without this the card's own dossier
                   tab would still be standing 44px down the edge making
                   room for a control that is not there. */
                (portrait ? " has-photo-flip" : "")
            }
            ref={slotRef}
            onClickCapture={onCardClickCapture}
        >
            {Card ? (
                <Card performer={shown} cardWidth={cardMobile ? undefined : width} />
            ) : null}
            {extras}
        </div>
    );
};
