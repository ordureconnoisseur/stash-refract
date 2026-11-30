import React, { useEffect, useRef } from "react";
import { hasCustomFields } from "./api";
import { readBack, readFront, type Crop } from "./contract";
import { cropBackground } from "./geometry";
import { faceAnchor, pageCard } from "./measure";
import type { Side } from "./Sheet";
import { defaultBack } from "./sources";
import { load, usePics } from "./store";

/*
   The two tiles under the card: what each side shows now, and the way in
   to change it. The same component on Refract's own performer page and on
   Stash's, so the wording is decided once.
*/

export interface TilesProps {
    pid: string;
    /* The page's own image path, shown until this bundle's answer lands. */
    image?: string | null;
    onOpen: (side: Side, opener: HTMLElement) => void;
}

function thumbStyle(url: string | null, crop: Crop | null): React.CSSProperties {
    if (!url) return {};
    const u = `url("${url.replace(/"/g, "%22")}")`;
    if (crop) {
        const bg = cropBackground(crop);
        return { backgroundImage: u, backgroundSize: bg.size, backgroundPosition: bg.position };
    }
    /* No crop: the card's own cover fit, anchored where the card anchors
       it. */
    const a = faceAnchor(pageCard());
    return { backgroundImage: u, backgroundSize: "cover", backgroundPosition: `${a[0] * 100}% ${a[1] * 100}%` };
}

export const Tiles: React.FC<TilesProps> = ({ pid, image, onOpen }) => {
    const { data } = usePics(pid);
    /* The page hands down the image it is drawing. When that is not the
       image this answer knows, the performer was saved since the answer
       came (Stash's edit form, another tab), so ask again, once for each
       image the page reports. */
    const askedFor = useRef<string | null>(null);
    const known = data ? data.image : null;
    useEffect(() => {
        if (!image || !data || known === image || askedFor.current === image) return;
        askedFor.current = image;
        load(pid, true);
    }, [pid, image, known]);
    const cf = data ? data.cf : null;
    const front = data ? readFront(cf) : null;
    const back = data ? readBack(cf) : null;
    const def = data ? defaultBack(data) : null;
    const fieldsOk = data ? !data.narrow && hasCustomFields() : true;

    let frontSource = "Performer image";
    let frontAction = "Crop…";
    let frontUrl: string | null = (data ? data.image : image) || null;
    if (data && front && front.path) {
        frontSource = "Your pick, cropped";
        frontUrl = front.path;
    } else if (data && front) {
        frontSource = "Performer image, cropped";
    } else if (data && !data.hasImage) {
        frontSource = "No image yet";
        frontAction = "Choose…";
    }

    let backSource = " ";
    let backUrl: string | null = null;
    if (back) {
        backSource = "Your pick";
        backUrl = back.path;
    } else if (def) {
        backSource = def.label + ", your default";
        backUrl = def.url;
    }

    const own = !!back;
    const press = (side: Side) => (e: React.MouseEvent<HTMLButtonElement>) => onOpen(side, e.currentTarget);

    return (
        <div className="refract-cp-tiles" data-pid={pid}>
            <div className="refract-cp-tilerow">
                <button
                    type="button"
                    className="refract-cp-tile"
                    data-side="front"
                    aria-label={`Front: ${frontSource}. ${frontAction.replace("…", "")}`}
                    onClick={press("front")}
                >
                    <span className="refract-cp-thumb" aria-hidden="true">
                        <span style={thumbStyle(data && !data.hasImage && !(front && front.path) ? null : frontUrl, front ? front.crop : null)} />
                    </span>
                    <span className="refract-cp-tiletext">
                        <span className="refract-cp-tilelabel">Front</span>
                        <span className="refract-cp-tilesource">{frontSource}</span>
                        <span className="refract-cp-tileaction">{frontAction}</span>
                    </span>
                </button>
                <button
                    type="button"
                    className="refract-cp-tile"
                    data-side="back"
                    aria-label={`Back: ${backSource.trim() || "loading"}. Change`}
                    onClick={press("back")}
                >
                    <span className="refract-cp-thumb" aria-hidden="true">
                        <span style={thumbStyle(backUrl, back && back.crop ? back.crop : null)} />
                    </span>
                    <span className="refract-cp-tiletext">
                        <span className="refract-cp-tilelabel">Back</span>
                        <span className="refract-cp-tilesource">{backSource}</span>
                        <span className="refract-cp-tileaction">Change…</span>
                    </span>
                </button>
            </div>
            {own ? null : (
                <p className="refract-cp-tilenote">
                    {fieldsOk
                        ? "The back follows your default until you pick one for this performer."
                        : "The back follows your default. Keeping a pick for one performer needs Stash 0.28 or newer."}
                </p>
            )}
        </div>
    );
};
