import React from "react";
import { hasRealLogo } from "./types";
import type { StudioData } from "./types";

/*
   The mark.

   A studio logo is not a portrait and it is not cover art: it is a
   wordmark, usually drawn light on transparent for a dark site, at a
   ratio measured across this library between 1.89:1 and 5.30:1, and
   sometimes an SVG carrying only a viewBox. Three things follow, and all
   three are already law:

   1. **The plate takes a definite width and the image fills it.** Sizing
      the two from each other is circular and the browser resolves it to
      nothing: measured, with both auto, the Brazzers and Tushy SVG marks
      computed `width: 0px` and rendered at 22 x 22, which is padding and
      rim and no picture (DESIGN_SYSTEM 7.19). The PNG marks beside them
      were fine, which is what makes this trap survive a review.
   2. **The plate hugs the mark rather than framing it.** A border or a
      radius on a box the content does not fill frames the box, so the
      height cap sits above every ratio that actually occurs and nothing
      is letterboxed.
   3. **The plate stays dark in both modes.** It looks wrong written down
      and it is right on screen: sampled logo luminance runs 47 to 239, so
      a plate light enough for a black mark erases a white one, and the
      marks are overwhelmingly light-on-transparent. Flipping it to white
      in light mode is what made the Brazzers wordmark vanish into its own
      ground with only the yellow ZZ left. The minority case, a genuinely
      dark logo, now suffers equally in both modes rather than only in
      one. That is a real trade, made knowingly, and it is the theme's.

   A studio with no logo draws nothing at all. Stash answers those with a
   placeholder glyph and says so in the query string; 516 of the 2,401
   studios here resolve that way, and a 280 by 105 plate around a 40px
   glyph reads as a broken box rather than an absent one (6.22 rule 1).
   The name then simply starts at the left edge.
*/
export const LogoPlate: React.FC<{ studio: StudioData }> = ({ studio }) => {
    if (!hasRealLogo(studio)) return null;
    return (
        <div className="refract-sr-logo">
            <img
                className="refract-sr-logo-img"
                src={studio.image_path || undefined}
                alt={studio.name}
            />
        </div>
    );
};
