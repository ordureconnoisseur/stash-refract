import React from "react";

/*
   Inline SVG, sized by the text box, coloured by currentColor
   (DESIGN_SYSTEM 6.12). Never emoji: on Windows an emoji glyph renders
   as a colour bitmap that ignores currentColor entirely.

   Paths are Font Awesome free-solid, the set Stash itself ships, so a
   glyph drawn here and the same glyph drawn by Stash are the same shape.
*/

export const HeartIcon: React.FC = () => (
    <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M225.8 468.2l-2.5-2.3L48.1 303.2C17.4 274.7 0 234.7 0 192.8l0-3.3c0-70.4 50-130.8 119.2-144 39.1-7.4 79.4 .9 109.4 22.8c12.2 8.9 19.4 18.2 27.4 28.5 8-10.3 15.3-19.6 27.4-28.5 30-21.9 70.3-30.2 109.4-22.8C462 53.5 512 113.9 512 184.3l0 3.5c0 41.9-17.4 81.9-48.1 110.4L289.6 466c-.8 .8-1.7 1.5-2.5 2.3-9.5 8.8-22 13.7-35 13.7s-25.5-4.9-35-13.7z" />
    </svg>
);

/* The step between one tag and the tag above it. A chevron rather than a
   slash because the lineage is a direction, not a path separator, and
   because a slash at this size is one pixel of ink that reads as a
   speck. */
/*
   The mark that closes the lineage row and says the next line is this
   tag. It was a filled chevron turned to point down, and at 8.4px
   beside a row of chips that is a dropdown's silhouette: the round-3
   review's R8. It has `cursor: auto` and no accessible name, so it read
   as a control that did nothing.

   It is a hairline elbow now, drawn rather than filled, in the same
   vocabulary the divider inside Stash's own tag chips took one round
   earlier: 1px, `--glass-border-bright`, no arrowhead. It descends and
   turns back towards the name, which is where the run continues. A
   rule cannot be mistaken for a button.
*/
export const LineageStep: React.FC = () => (
    <svg
        className="refract-tr-lineage-step"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="square"
        aria-hidden="true"
        focusable="false"
    >
        <path d="M9.5 1.5 V 8.5 H 2.5" />
    </svg>
);
