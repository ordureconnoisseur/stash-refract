import React, { useEffect, useRef } from "react";
import { AliasChips } from "./AliasChips";
import { CardPicturesSlot } from "./CardPicturesSlot";
import { useOwnEditOn } from "./editPage";
import { FavouriteButton } from "./FavouriteButton";
import { PageCard } from "./PageCard";
import { portraitPath } from "./format";
import { stashComponent } from "../plugin-api";
import type { PerformerData } from "./types";

/*
   The band: the card, and the identity beside it.

   The backdrop is the performer's own portrait, blurred behind a veil,
   as a background-image rather than a backdrop-filter. That is one
   raster for the band instead of a compositor layer that recomposites
   with everything moving over it, and it is what the patched band
   already does.

   The head is a grid of sections rather than a stack, because the top
   line has to hold the name, the icons beside it and the action row
   without any of them wrapping under each other.
*/

/*
   The name's last-resort backstop.

   The title row wraps now (pages.css), so the icons leave the line
   before the name is squeezed and the name only truncates when it is
   longer than the whole row. That case still exists, and a truncated
   identifier with no way to read it is the thing the finding was
   about, so the full name goes on `title` exactly when it is clipped
   and comes off again when it is not.

   An attribute write, not state: writing an attribute changes no
   geometry, so the measure cannot feed itself the way the alias row's
   did. A window resize is the only thing that changes the answer, and
   that is a plain listener rather than a ResizeObserver for the same
   reason.
*/
function useTruncationTitle(
    ref: React.MutableRefObject<HTMLSpanElement | null>,
    name: string,
    /* A hidden box measures 0 against 0, which reads as "not clipped"
       and would take the attribute off and leave it off. So the measure
       stands down on standby and re-runs when the band comes back. */
    owned: boolean
): void {
    useEffect(() => {
        const el = ref.current;
        if (!el || !owned) return undefined;
        const sync = () => {
            if (el.scrollWidth > el.clientWidth + 1) {
                el.setAttribute("title", name);
            } else {
                el.removeAttribute("title");
            }
        };
        sync();
        window.addEventListener("resize", sync);
        return () => window.removeEventListener("resize", sync);
    }, [ref, name, owned]);
}

export const Band: React.FC<{
    performer: PerformerData;
    actions?: React.ReactNode;
    standing?: React.ReactNode;
    quality?: React.ReactNode;
    /* False while the band is on standby behind Stash's page: mounted,
       hidden, and measuring nothing. */
    owned?: boolean;
    /* A performer with no picture and nothing recorded. The band then
       stops being a stage for a portrait and becomes the size of what
       it holds: see the note on the class in pages.css. */
    sparse?: boolean;
    children?: React.ReactNode;
}> = ({ performer, actions, standing, quality, owned = true, sparse, children }) => {
    const ExternalLinkButtons = stashComponent<{ urls?: string[] }>("ExternalLinkButtons");
    const shot = portraitPath(performer.image_path);
    const aliases = (performer.alias_list || []).filter(Boolean);
    const nameRef = useRef<HTMLSpanElement | null>(null);
    useTruncationTitle(nameRef, performer.name, owned);
    /* The card pictures tiles live under the card on Refract's Edit page.
       They stay here only when Edit opens Stash's form instead (or the
       Edit page is missing), so they are always reachable somewhere. */
    const tilesOnEdit = useOwnEditOn();

    return (
        <div className={"refract-pr-band" + (sparse ? " is-sparse" : "")}>
            <div
                className="refract-pr-fill"
                data-shot={shot ? "1" : undefined}
                style={
                    shot
                        ? ({
                              "--refract-pr-shot": 'url("' + shot + '")',
                          } as React.CSSProperties)
                        : undefined
                }
                aria-hidden="true"
            >
                <div className="refract-pr-blur" />
                <div className="refract-pr-veil" />
            </div>

            {/* The card and, when Edit opens Stash's form, the front and
                back tiles under it. One column, so the tiles follow the
                card wherever the band puts it (pages.css,
                .refract-pr-cardcol). */}
            <div className="refract-pr-cardcol">
                <PageCard performer={performer} />
                {tilesOnEdit ? null : (
                    <CardPicturesSlot pid={String(performer.id)} image={performer.image_path || null} />
                )}
            </div>

            <div className="refract-pr-head">
                <h2 className="refract-pr-title">
                    <span className="refract-pr-name" ref={nameRef}>
                        {performer.name}
                    </span>
                    {performer.disambiguation ? (
                        <span className="refract-pr-disambiguation">
                            {performer.disambiguation}
                        </span>
                    ) : null}
                    <span className="refract-pr-name-icons">
                        <FavouriteButton
                            id={performer.id}
                            favourite={!!performer.favorite}
                        />
                        {ExternalLinkButtons ? (
                            <ExternalLinkButtons urls={performer.urls || undefined} />
                        ) : null}
                    </span>
                </h2>

                {actions ? <div className="refract-pr-actions">{actions}</div> : null}

                <AliasChips aliases={aliases} />

                {/* Stash's header, in name only, for plugins that write
                    under the name. Header plugins find Stash's page by
                    `.performer-head h2` and insert their rows after it;
                    this page draws neither, so they drew nothing here.
                    The box is the shape they ask for and nothing more:
                    the class, and the name in a hidden h2. It holds no
                    Refract content, React renders nothing into it past
                    the h2, and it shows nothing until something else
                    puts a node in it (pages.css). Route map item 10.
                    The name sits in a span with Stash's own
                    `performer-name` class because that is where plugins
                    read it: Performer Image Search takes the first
                    `.performer-name`, then the first span of
                    `.performer-head h2`, then the tab title, which on
                    this page would have searched for "Unknown
                    Performer". */}
                <div className="performer-head refract-pr-plugin-head">
                    <h2 hidden>
                        <span className="performer-name">{performer.name}</span>
                    </h2>
                </div>

                {standing}
                {quality}
                {children}
            </div>
        </div>
    );
};
