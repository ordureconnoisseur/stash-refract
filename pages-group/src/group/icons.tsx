import React from "react";

/*
   Inline SVG, sized by the text box, coloured by currentColor
   (DESIGN_SYSTEM 6.12). Never emoji: on Windows an emoji glyph renders
   as a colour bitmap that ignores currentColor entirely.

   Paths are Font Awesome free-solid, the set Stash itself ships, so a
   glyph drawn here and the same glyph drawn by Stash are the same shape.
   `faRefresh` is the icon Stash puts on the group page's own flip
   control, kept so the control is recognisably the same one.
*/

export const RefreshIcon: React.FC = () => (
    <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M463.5 224l8.5 0c13.3 0 24-10.7 24-24l0-128c0-9.7-5.8-18.5-14.8-22.2s-19.3-1.7-26.2 5.2L413.4 96.6c-87.6-86.5-228.7-86.2-315.8 1c-87.5 87.5-87.5 229.3 0 316.8s229.3 87.5 316.8 0c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0c-62.5 62.5-163.8 62.5-226.3 0s-62.5-163.8 0-226.3c62.2-62.2 162.7-62.5 225.3-1L327 183c-6.9 6.9-8.9 17.2-5.2 26.2s12.5 14.8 22.2 14.8l119.5 0z" />
    </svg>
);

export const ChevronIcon: React.FC = () => (
    <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
    </svg>
);
