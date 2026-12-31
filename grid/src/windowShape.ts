/* WHETHER A WINDOW RESIZE CAN HAVE CHANGED A CARD. Shared by the three canvas
   grids; each bundle compiles its own copy.

   A phone browser hides its address bar as the page is scrolled down and
   brings it back on the way up, and each time the window gets taller or
   shorter and fires `resize`. No card depends on the window's height, but
   the grids answered every resize with a full relayout, which drops every
   baked picture and plate: the list went dark, then showed its captions,
   then its pictures, on every change of direction (forum posts #253, #259
   and #265).

   What a card is made from is the row's width, the device's pixel ratio and
   the root font size (the browser's own zoom moves one or more of these).
   While the window's width and the other two stand, only the height moved,
   and the grid keeps its cards and gives the canvas its new height. A row
   that changed width inside the same window (a scrollbar, the sidebar) is
   its resize observer's to answer (reflow). */
export class WindowShape {
  private seen = ''

  private now(): string {
    return window.innerWidth + ' ' + window.devicePixelRatio + ' ' + getComputedStyle(document.documentElement).fontSize
  }

  /** Remember the window the cards are being made for. */
  note(): void {
    this.seen = this.now()
  }

  /** True when nothing but the height has changed since `note`. */
  onlyHeight(): boolean {
    return this.seen !== '' && this.seen === this.now()
  }
}
