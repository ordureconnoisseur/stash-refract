import React from "react";

/*
   Inline SVG, sized by the text box, coloured by currentColor
   (DESIGN_SYSTEM 6.12). Never emoji: on Windows an emoji glyph renders
   as a colour bitmap that ignores currentColor entirely.

   Paths are Font Awesome free-solid, the set Stash itself ships, so a
   glyph drawn here and the same glyph drawn by Stash are the same shape.
   The heart is `faHeart` and the box is `faBox`, which are exactly what
   Stash's own `FavoriteIcon` and `OrganizedButton` use on this page.
*/

export const HeartIcon: React.FC = () => (
    <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M225.8 468.2l-2.5-2.3L48.1 303.2C17.4 274.7 0 234.7 0 192.8l0-3.3c0-70.4 50-130.8 119.2-144 39.1-7.4 79.4 .9 109.4 22.8c12.2 8.9 19.4 18.2 27.4 28.5 8-10.3 15.3-19.6 27.4-28.5 30-21.9 70.3-30.2 109.4-22.8C462 53.5 512 113.9 512 184.3l0 3.5c0 41.9-17.4 81.9-48.1 110.4L289.6 466c-.8 .8-1.7 1.5-2.5 2.3-9.5 8.8-22 13.7-35 13.7s-25.5-4.9-35-13.7z" />
    </svg>
);

export const BoxIcon: React.FC = () => (
    <svg viewBox="0 0 448 512" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M50.7 58.5L0 160l208 0 0-128L93.7 32C75.5 32 58.9 42.3 50.7 58.5zM240 160l208 0L397.3 58.5C389.1 42.3 372.5 32 354.3 32L240 32l0 128zm208 32L0 192 0 416c0 35.3 28.7 64 64 64l320 0c35.3 0 64-28.7 64-64l0-224z" />
    </svg>
);
