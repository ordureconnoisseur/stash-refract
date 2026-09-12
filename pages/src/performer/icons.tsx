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

/*
   The photo flip tab's glyph. NOT Font Awesome: refract.js hand-draws
   its own flip icon for the same reason (the stock one keeps a dashed
   axis and open stroke ends, which turn to noise below 16px), and this
   is that icon's composition with picture frames in place of its
   pennants -- one face solid, the other outlined at 0.6, an axis down
   the middle. It reads as the same "turn this over" family as the
   card's own tab 44px below it while saying that what turns is a
   picture. currentColor throughout, so it tints with its button.
*/
export const PhotoFlipIcon: React.FC = () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <rect x="2" y="5" width="8" height="14" rx="1.5" fill="currentColor" />
        <rect
            x="14"
            y="5"
            width="8"
            height="14"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity="0.6"
        />
        <path d="M12 3v18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);
