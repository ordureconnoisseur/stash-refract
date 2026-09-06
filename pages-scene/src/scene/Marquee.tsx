import React from "react";
import { stashComponent } from "../plugin-api";
import { AppLink } from "./Link";
import { primaryFile, resolutionLabel } from "./format";
import { bodyHasClass } from "../settings";
import { useStashConfiguration } from "../stash-service";
import type { SceneData } from "./types";

/*
   The marquee: who made it, what it is called, what it is.

   Three levels and no more (3.5 rule 2). The studio is an eyebrow
   (6.13): it labels, so it is never brighter than the title it
   introduces, which is P1's canonical failure on this exact surface.
   The title is the only display-sized thing in the panel. The
   specification line under it is secondary text, and every part of it is
   omitted when the file does not have the fact rather than drawn as an
   empty stub: an empty slot carries information and a placeholder
   destroys it (6.22).

   The studio banner is a setting the theme already has. With
   `refract-studio-banner` on, the studio's own logo is drawn instead of
   its name; without it, the name, which is what the panel ships with.
   Stash's own `showStudioText` says the same thing from the other side
   and is honoured too, so a user who has asked Stash for text never gets
   an image.
*/
export const Marquee: React.FC<{ scene: SceneData; title: string }> = ({
    scene,
    title,
}) => {
    const { ui } = useStashConfiguration();
    /* Stash's own truncator, from the registry. A scene with no title
       shows its file name, and file names are unbounded user input: two
       lines and a tooltip is the budget, and it is Stash's own rule
       (`TruncatedText lineCount={2}`) as well as 6.4's. */
    const TruncatedText = stashComponent<{
        text?: string | null;
        lineCount?: number;
        className?: string;
    }>("TruncatedText");
    const file = primaryFile(scene);
    const studio = scene.studio;

    const wantsBanner = bodyHasClass("refract-studio-banner") && !ui.showStudioText;
    const logo =
        studio && studio.image_path && !/default=true$/.test(studio.image_path)
            ? studio.image_path
            : undefined;

    const resolution = resolutionLabel(file && file.width, file && file.height);
    const frameRate = file && file.frame_rate ? Math.round(file.frame_rate * 100) / 100 : 0;

    const specs: React.ReactNode[] = [];
    if (scene.date) {
        specs.push(
            <span className="refract-sp-date" key="date" data-value={scene.date}>
                {formatDate(scene.date)}
            </span>
        );
    }
    if (frameRate) {
        specs.push(
            <span className="refract-sp-fps" key="fps" data-value={frameRate}>
                {frameRate} fps
            </span>
        );
    }
    if (resolution) {
        specs.push(
            <span className="refract-sp-res" key="res" data-value={resolution}>
                {resolution}
            </span>
        );
    }

    return (
        <header className="refract-sp-head">
            {studio ? (
                <AppLink
                    to={"/studios/" + studio.id}
                    className="refract-sp-studio"
                    title={studio.name}
                >
                    {wantsBanner && logo ? (
                        <img src={logo} alt={studio.name} className="refract-sp-studio-logo" />
                    ) : (
                        studio.name
                    )}
                </AppLink>
            ) : null}
            <h1
                className={
                    "refract-sp-title" + (studio ? "" : " refract-sp-title-lead")
                }
                title={title}
            >
                {TruncatedText ? <TruncatedText text={title} lineCount={2} /> : title}
            </h1>
            {/*
                The theme's own marker "See All" injector reads
                `.scene-header-container h3.scene-header` for the label it
                writes into the filter chip, and falls back to "Scene
                <id>" when it finds nothing. The owned panel draws the
                title as `h1.refract-sp-title`, so on 63572 the link
                arrived labelled "Scene 63572" where the patched panel
                carried the file name. The class is a contract this panel
                keeps rather than a heading the design has a place for,
                so it is rendered and hidden from sight and from
                assistive technology alike: the visible h1 above is the
                heading, and a second one would be a duplicate to a
                screen reader. Section 6 of the route map now lists it.
            */}
            <h3 className="scene-header refract-sp-hook" aria-hidden="true">
                {title}
            </h3>
            {specs.length ? (
                <p className="refract-sp-specs">
                    {specs.map((s, i) => (
                        <React.Fragment key={i}>
                            {i > 0 ? <span className="refract-sp-sep" aria-hidden="true" /> : null}
                            {s}
                        </React.Fragment>
                    ))}
                </p>
            ) : null}
        </header>
    );
};

/*
   Stash renders the date through react-intl's FormattedDate, which reads
   the user's locale. Ours does the same through Intl.DateTimeFormat,
   which is the same data without a component dependency, and falls back
   to the stored string if the browser cannot parse it. Scene dates are
   plain YYYY-MM-DD with no zone, so they are parsed as a local date
   rather than as UTC midnight, which is what shifts a date back a day in
   western time zones.
*/
function formatDate(value: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!m) return value;
    try {
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
        }).format(d);
    } catch {
        return value;
    }
}
