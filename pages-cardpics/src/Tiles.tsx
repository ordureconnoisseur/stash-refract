import React, { useEffect, useRef, useState } from "react";
import { hasCustomFields } from "./api";
import { defaultBackCrop, fits, readBack, readFront, type Crop, type Cut } from "./contract";
import { cropBackground } from "./geometry";
import { faceAnchor, pageCard } from "./measure";
import { cssUrl, pictureSize } from "./picture";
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
    const u = cssUrl(url);
    if (crop) {
        const bg = cropBackground(crop);
        return { backgroundImage: u, backgroundSize: bg.size, backgroundPosition: bg.position };
    }
    /* No crop: the card's own cover fit, anchored where the card anchors
       it. */
    const a = faceAnchor(pageCard());
    return { backgroundImage: u, backgroundSize: "cover", backgroundPosition: `${a[0] * 100}% ${a[1] * 100}%` };
}

/* undefined until known, null when the picture will not load. */
function usePictureSize(url: string | null): { W: number; H: number } | null | undefined {
    const [got, setGot] = useState<{ url: string | null; size: { W: number; H: number } | null }>({ url: null, size: null });
    useEffect(() => {
        if (!url) return;
        let live = true;
        pictureSize(url).then((size) => {
            if (live) setGot({ url, size });
        });
        return () => {
            live = false;
        };
    }, [url]);
    return url && got.url === url ? got.size : undefined;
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

    /* A picture picked for the front that no longer loads (deleted, or a
       link that went away): every card draws the performer's own image
       instead, so the tile shows that and says why. */
    const pickSize = usePictureSize(front && front.path ? front.path : null);
    const pickMissing = !!(front && front.path) && pickSize === null;

    /* A crop is drawn only while its picture has the size it was cut
       from (the stale rule every card follows). Until that size is known
       the thumbnail waits, so it never shows one framing and then
       another. */
    let frontUrl: string | null = (data ? data.image : image) || null;
    let frontCut: Cut | null = front ? { crop: front.crop, img: front.img } : null;
    if (data && front && front.path && pickMissing) {
        frontUrl = data.hasImage ? data.image : null;
        frontCut = null;
    } else if (data && front && front.path) {
        frontUrl = front.path;
    }
    const frontSize = usePictureSize(data && frontCut ? frontUrl : null);
    const frontWait = !!frontCut && frontSize === undefined;
    const frontStale = !!frontCut && !frontWait && !(frontSize && fits(frontCut, frontSize.W, frontSize.H));
    const frontCrop: Crop | null = frontCut && !frontWait && !frontStale ? frontCut.crop : null;

    let frontSource = "Performer image";
    let frontAction = "Crop…";
    if (data && front && front.path && pickMissing) {
        frontSource = "Your pick is missing";
    } else if (data && front && front.path) {
        frontSource = frontStale ? "Your pick" : "Your pick, cropped";
    } else if (data && front) {
        frontSource = frontStale ? "Performer image" : "Performer image, cropped";
    } else if (data && !data.hasImage) {
        frontSource = "No image yet";
        frontAction = "Choose…";
    }

    let backSource = " ";
    let backUrl: string | null = null;
    let backCut: Cut | null = null;
    if (back) {
        backSource = "Your pick";
        backUrl = back.path;
        backCut = back.crop && back.img ? { crop: back.crop, img: back.img } : null;
    } else if (def && data) {
        backSource = def.label + ", your default";
        backUrl = def.url;
        /* The default borrows the front's crop where the cards do. */
        backCut = defaultBackCrop(cf, def.url, data.image);
    }
    const backSize = usePictureSize(backCut ? backUrl : null);
    const backWait = !!backCut && backSize === undefined;
    const backCrop: Crop | null = backCut && backSize && fits(backCut, backSize.W, backSize.H) ? backCut.crop : null;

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
                        <span style={thumbStyle(frontWait || (data && !data.hasImage && !(front && front.path)) ? null : frontUrl, frontCrop)} />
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
                        <span style={thumbStyle(backWait ? null : backUrl, backCrop)} />
                    </span>
                    <span className="refract-cp-tiletext">
                        <span className="refract-cp-tilelabel">Back</span>
                        <span className="refract-cp-tilesource">{backSource}</span>
                        <span className="refract-cp-tileaction">Change…</span>
                    </span>
                </button>
            </div>
            {pickMissing ? (
                <p className="refract-cp-tilenote">
                    The picture picked for the front could not be loaded, so the card shows the performer's own image instead.
                </p>
            ) : null}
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
