/*
   The theme's transient chrome, and the two things this panel has to do
   about it.

   `refract.js` paints its own centred operations menu INTO the panel it
   restyles (`initOperationMenuOverlay`): a full-panel scrim with a glass
   card of items, appended with `panel.appendChild(overlay)`. The panel
   this bundle renders is the same element, so the overlay is a direct
   child of this bundle's standby stage, and it is addressed by the theme
   through `document.querySelector`.

   Two consequences, both measured, both answered here:

   1. A hand-over carries the chrome out of the document with the stage,
      where the theme cannot find its own node (scene-fixes-4 N2). So the
      stage sheds it on the way out.
   2. The overlay covers the kebab that opened it, and the theme dismisses
      it only when the press lands on the scrim itself, so a press that
      lands on the card dismisses nothing (review5 N1). So the panel
      dismisses it on any press that is not on an item.

   The selector list is the theme's overlays, the things `refract.js`
   appends to this panel and removes again by hand. Nothing a plugin
   INJECTS is here: the heart Advanced Rating appends inside
   `.scene-toolbar-group` is exactly what the standby stage exists to
   carry, and the difference is not "whose node is it" but "is it
   transient".
*/
export const THEME_TRANSIENT_CHROME = ".st-op-menu-overlay";

/* The theme's own item class inside that chrome. A press on one of these
   runs an operation and is none of this panel's business. */
export const THEME_OP_MENU_ITEM = ".st-op-menu-item";

/* Remove every piece of the theme's transient chrome under `root`. The
   same removal the theme's own `closeOperationMenuOverlay` does, which is
   the only door: `refract.js` exports nothing. */
export function removeThemeChrome(root: ParentNode): number {
    let n = 0;
    try {
        const gone = root.querySelectorAll(THEME_TRANSIENT_CHROME);
        for (let i = 0; i < gone.length; i += 1) {
            const el = gone[i];
            if (el.parentNode) {
                el.parentNode.removeChild(el);
                n += 1;
            }
        }
    } catch {
        /* ignore */
    }
    return n;
}
