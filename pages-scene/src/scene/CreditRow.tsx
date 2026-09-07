import React, { useState } from "react";
import { stashComponent } from "../plugin-api";
import { AppLink } from "./Link";
import { LESS_LABEL, MORE_LABEL } from "./types";
import type { ScenePerformer } from "./types";

/*
   The credit row.

   Who is in this scene is the panel's second question after what it is,
   and the answer has to survive a cast of one and a cast of eleven in a
   338px column. The theme settled the composition: a row of faces, the
   names under it, and a disclosure that turns the row into the real
   cards. Faces first because the image is the subject (P1), and because
   eleven identical name chips are anti-informative in a way eleven
   faces are not.

   Collapsed, this is Refract's own markup: an anchor and an image per
   performer, five of them, overlapping. That is four nodes each against
   the roughly thirty a `PerformerCard` costs, and the patched panel
   pays the thirty and then hides twenty-six of them with CSS.

   Expanded, it is Stash's `PerformerCard`, unchanged and from the
   registry, so the hover popover, the favourite, the o-counter and every
   link on the card are Stash's own and a third party's patch on
   `PerformerCard` still fires. Nothing the card could do is lost; it is
   one click away rather than always drawn, which is what P6 permits and
   P7 asks for.
*/

const STACK = 5;

export const CreditRow: React.FC<{
    performers: ScenePerformer[];
    /* Stash ages performers against the scene's date rather than today,
       which is the only correct answer on an old scene. */
    ageFromDate?: string | null;
}> = ({ performers, ageFromDate }) => {
    const [open, setOpen] = useState(false);
    const PerformerCard = stashComponent<{
        performer: ScenePerformer;
        ageFromDate?: string;
    }>("PerformerCard");

    if (!performers.length) return null;

    const sorted = sortPerformers(performers);
    const shown = sorted.slice(0, STACK);
    const beyond = sorted.length - shown.length;

    return (
        <section className={"refract-sp-credit" + (open ? " is-open" : "")}>
            <h2 className="refract-sp-label">
                {sorted.length === 1 ? "Performer" : "Performers"}
                <span className="refract-sp-count">{sorted.length}</span>
            </h2>

            {open && PerformerCard ? (
                <div className="refract-sp-cards">
                    {sorted.map((p) => (
                        <PerformerCard
                            key={p.id}
                            performer={p}
                            ageFromDate={ageFromDate || undefined}
                        />
                    ))}
                </div>
            ) : (
                <div className="refract-sp-faces">
                    {shown.map((p, i) => (
                        <AppLink
                            key={p.id}
                            to={"/performers/" + p.id}
                            className="refract-sp-face"
                            title={p.name}
                        >
                            {p.image_path ? (
                                <img
                                    src={p.image_path}
                                    alt=""
                                    loading={i === 0 ? undefined : "lazy"}
                                />
                            ) : (
                                <span className="refract-sp-face-initial" aria-hidden="true">
                                    {p.name.slice(0, 1)}
                                </span>
                            )}
                        </AppLink>
                    ))}
                    {beyond > 0 ? (
                        <span className="refract-sp-face-more">+{beyond}</span>
                    ) : null}
                </div>
            )}

            <div className="refract-sp-credit-foot">
                <p className="refract-sp-names">
                    {sorted.map((p, i) => (
                        <React.Fragment key={p.id}>
                            {i > 0 ? ", " : null}
                            <AppLink to={"/performers/" + p.id}>{p.name}</AppLink>
                        </React.Fragment>
                    ))}
                </p>
                {PerformerCard ? (
                    <button
                        type="button"
                        className="refract-sp-more"
                        aria-expanded={open}
                        onClick={() => setOpen((o) => !o)}
                    >
                        {open ? LESS_LABEL : MORE_LABEL}
                        <span className="refract-sp-hook">
                            {" of the performers"}
                        </span>
                    </button>
                ) : null}
            </div>
        </section>
    );
};

/*
   Stash's own `sortPerformers` (`core/performers.ts`), which is not
   exported: by gender in a fixed order, then by name within a gender.
   Reproduced rather than improved on, because the order matters more
   here than it does on Stash's page: only the first five get a face, so
   a different sort would show a different cast.
*/
const GENDER_ORDER = [
    "FEMALE",
    "TRANSGENDER_FEMALE",
    "MALE",
    "TRANSGENDER_MALE",
    "INTERSEX",
    "NON_BINARY",
];

function sortPerformers(performers: ScenePerformer[]): ScenePerformer[] {
    return performers.slice().sort((a, b) => {
        if (a.gender === b.gender) return (a.name || "").localeCompare(b.name || "");
        const ai = a.gender ? GENDER_ORDER.indexOf(a.gender) : GENDER_ORDER.length;
        const bi = b.gender ? GENDER_ORDER.indexOf(b.gender) : GENDER_ORDER.length;
        return (ai < 0 ? GENDER_ORDER.length : ai) - (bi < 0 ? GENDER_ORDER.length : bi);
    });
}
