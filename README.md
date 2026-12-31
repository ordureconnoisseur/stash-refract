# Refract

A dark, frosted-glass theme for [Stash](https://github.com/stashapp/stash). Refract restyles all of Stash and draws its main pages itself: the home page, the scene, performer, studio, tag and group pages, the card lists and the tagger. It adds eight accent colours, rating tiers on every card, a card customiser and a phone layout with a bottom dock.

![The scene list cycling through Refract's eight accent colours](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-accents.gif)

**Version 1.30.3** · Stash 0.27 or later (some pages need a newer Stash, see [Compatibility](#compatibility)) · Dark only · [Install](#install)

Screenshots come from a real library with every picture blurred; the group page is from a test library.

## Contents

- [What Refract redesigns](#what-refract-redesigns)
- [Features](#features)
- [Install](#install)
- [Compatibility](#compatibility)
- [Support](#support)

## What Refract redesigns

Refract draws most of these pages and lists itself, in place of Stash's own. Each of those has a switch under **Settings > Interface > Refract > Pages and lists Refract draws**. All are on by default except the tagger; turn one off and you get Refract's restyle of Stash's own page instead.

### Top bar

On a computer, Refract draws the bar along the top itself (**Top bar**, on by default). Every button is one size and one style, the buttons your plugins add included: Refract copies them in, and draws a plugin's solid icon a little smaller so it weighs the same as the line icons around it.

- Drag a button to move it. Drag it past the line to tuck it behind the arrow at the end of the row; the arrow opens them again.
- Right-click a button (or press and hold on a touchscreen) to open its page in a new tab or window, keep it in front, hide it behind the line, show the plugin's own button instead of Refract's copy, or reset the bar to Stash's order.
- From the keyboard, Tab reaches the bar first, the arrow keys move along it, Space picks a button up to move it, and plugin drop-downs open and work from the keyboard.
- Turn **Top bar** off to get Stash's own bar back, restyled. Phones keep the dock (see [Phone layout and dock](#phone-layout-and-dock)).

### Home page

![Refract's home page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-home.jpg)

- Scene and performer rows are drawn in one piece, so a long row scrolls smoothly. Each row shows whole cards, with arrows and a scroll bar under it.
- Every other row stays as Stash draws it, and rows that other plugins add (Stash Curator, for example) still show.

### Scene page and player

![Refract's scene page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-scene-page.jpg)

- The details sit in one panel beside the player: studio, title, date, frame rate and resolution at the top, then one control strip with the rating tier, your rating, the play count, the O counter, the organised toggle and the operations menu.
- Hold the O counter to take one off.
- Tags are ordered rarest first, so the ones that say most about this scene come first. The row folds to what fits, with the rest one click away.
- Performers collapse to a row of faces.
- The page stays on the tab you have open while a video plays, even alongside other plugins that patch the scene page.
- The player itself is Stash's. Refract adds buttons over it to go back 10 seconds, play, and go forward 10 seconds, which you can turn off. The controls stay up for 2 seconds after you move the mouse and 3 after a tap.
- On a touch screen, double tap the left side of the picture to go back 10 seconds and the right side to go forward. Each further tap adds 10.
- One press starts a video, also when your browser cannot play the file itself and Stash has to convert it.
- On a phone or tablet the player takes the shape of the video, so an upright one fills the width of the screen, up to 70% of its height.
- The speed you pick stays for the next scene, in that browser, and shows in the player's bar whenever it is not 1x.
- Extra keys: `<` and `>` for slower and faster, `;` and `'` for the frame before and after, `{` and `}` for the marker before and after. Stash's own keys work as before, and **Extra player keys** in settings turns these off.
- Fold the side panel away and it stays folded on the next scene.
- **Scene metadata** (on by default) shows Created at, Updated at, Production date, Scene code and Director at the top of the Details tab.
- Below 1200px wide, the player sits above the details.

### Performer, studio, tag and group pages

![Refract's performer page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-performer-page.jpg)

**Performer page.** The performer's own card sits at the top left and turns over to show its back. Beside it: name, aliases, favourite heart, the rating tier and rating, their ranking among your rated performers (or Ascension's rank, if you use it), and a grid of facts (gender, age, country, hair and eye colour, height and the rest). Details run the full width of the page. An **Edit Tags** tab lets you pick the performer's tags from a list grouped by parent tag, with a search. **Edit** opens Refract's edit page: the performer's card sits on the left and changes as you type, every field is in one sheet beside it, and Save sends only the fields you changed. **Scrape with...** shows what a fill would change before anything is saved. Stash's own form is a link on the page, and the **Edit opens** setting makes Edit open Stash's form instead.

**Card pictures.** Two tiles under the performer's card, **Front** and **Back**, on Refract's edit page (on the performer page itself when Edit opens Stash's form) and on Stash's own performer page. Front crops how the picture sits on the card without touching the performer's image, or replaces the image. Back picks the picture on the back of the card: your default, the front cropped on its own, one of their scenes or photos, a file or a link, cropped the same way. The frame shades what the card's banner and pills will cover, and the sheet warns you when a crop is too small to stay sharp. The choices are kept in the performer's custom fields (`refract_front` and `refract_back`).

![Refract's studio page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-studio-page.jpg)

**Studio page.** The logo, tier and rating sit at the top. For a network, two buttons show the scene count for this studio alone and with all its sites, so you can see what each choice shows before you pick it. A grid lists the network's sites ranked by how many scenes each one holds (the first twelve, with the rest one click away).

![Refract's tag page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-tag-page.jpg)

**Tag page** (Stash 0.32 or later). Parent tags move above the name, and the two counts (this tag, and with all its sub-tags) follow whichever tab is open.

![Refract's group page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-group-page.jpg)

**Group page** (Stash 0.32 or later). The two covers become one sleeve: the front fills the frame, and **Back** turns it over. Clicking it opens Stash's own viewer. The scene count, running time and release date are stated once at the top, with the studio, director and synopsis below.

### Card grids and cards

![Refract's scene list](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-scene-list.jpg)

- The scene and performer lists, and the studio, tag, group, gallery and image lists, are drawn in one piece rather than a card at a time. Same cards, same toolbar, same filters. If your browser has no WebGL, you get the theme's normal list.
- Scene cards play one hover preview at a time instead of a video for every card on screen. Scrub along a card and click to open the scene at that moment. Cards show a bar for how far you have watched.
- A scene card carries its rating, tier ribbon, studio logo (click it to open the studio), duration and performer faces. Hovering a face shows the performer's name or their whole card, as you choose.
- Performer cards are playing cards: a name banner, stat pills, and a back you can turn to.
- Both cards come in a **Refract** style and a **Classic** style that keeps Stash's own layout. See [Rating tiers](#rating-tiers) and [Card customiser](#card-customiser).

![Refract's performer list](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-performer-list.jpg)

### New performer page

Adding a performer opens Refract's page in place of Stash's form. Type a name and press Enter to search your stash-box or a scraper, or paste a link to read it with a scraper. Results show as the cards they would become, you choose which of the record's images to keep before anything is saved, and the page tells you if the name is already in your library. Every field Stash's form has is one click away, and Stash's own form is a link on the page.

### The tagger

Off until you turn it on (**Tagger**). The Tagger view of those four lists becomes a match desk:

- One item at a time, with the stash-box's results ranked by the facts that agree with yours.
- Every field a save would change is shown beside your current value before you save.
- Saves go through Stash's own actions, and the scene desk sends fingerprints to the stash-box only when you ask it to.
- Scene scrapers are offered too. Picking one opens Stash's own tagger with that scraper already chosen, under a bar that takes you back to the desk.

### Settings

![Refract's section in Settings > Interface](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-settings.jpg)

- Refract's settings live in their own section of Stash's **Settings > Interface** page.
- They are saved with your Stash settings, so every browser and device you open Stash on gets the same theme.
- Stash's own settings rows are redrawn: the value shows in a field you click to edit in place. Enter saves, Escape cancels.
- **Settings > Plugins** can sort enabled plugins first (**Group plugins by enabled state**, off by default).
- The **Scene Duplicate Checker** (Settings > Tools) shows each group of duplicates as panels with the space you would get back, and a **Select** button ticks the copies Refract suggests. Deleting is still Stash's own action.

### Phone layout and dock

![Refract on a phone: home page, scene list, scene page and performer page](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-phone.jpg)

- On a phone the navbar becomes a dock at the bottom of the screen. It starts with Scenes, Performers, Studios and Tags, and the menu button at the end opens a drawer with everything else.
- Pick up to six icons for the dock under **Settings > Interface > Refract > Mobile dock**. Plugin buttons can go in it too.
- List toolbars shrink to search, add, filter and one **Sort and view** sheet, which holds the sort, one or two columns of cards, and the reshuffle and play buttons.
- Pages stack into one column: the player above the scene details, the performer's card above their facts.

### Lists, filters and toolbars

- The bar along the top is covered under [Top bar](#top-bar).
- Each list's toolbar is one bar: search, saved filters, filter, sort, page size, play, more, display mode and zoom.
- The view-mode buttons fold into one icon with a chevron that opens the rest (**View-mode minimiser**; turn it off for Stash's row of buttons).
- The filter sidebar becomes a floating sheet, opened from the **Filters** tab on the left edge of the page.
- Active-filter chips are hidden to keep the toolbar tidy; the filter button shows how many filters are on. **Active-filter chips** brings the row back.
- Bulk edit checkboxes show all three states: set, unset, and no change.

### Multiview

With [stash-multiview](https://github.com/ordureconnoisseur/stash-multiview) installed, Multiview gets one entry point: an icon in the navbar on desktop, and a slot in the dock on a phone. It opens one tray that lists what is on the wall and carries its controls. The queue stays Multiview's own, and the Multiview player page picks up your accent colour.

## Features

### Eight accents

Orange (the default), blue, pink, red, yellow, purple, green and teal. Click a swatch under **Settings > Interface > Refract > Accent colour** and it applies at once.

For a colour that is not one of the eight, leave the swatch on Orange and add this to **Settings > Interface > Custom CSS**:

```css
body.stash-liquid-glass {
    --accent: #6366f1;
    --accent-bright: #818cf8;
    --accent-light: #c7d2fe;
    --accent-rgb: 99, 102, 241;
}
```

The glow and tint colours follow `--accent-rgb`. [`css/01_tokens.css`](./css/01_tokens.css) has the full list of variables.

### Rating tiers

With **Rating flourish** on **Extravagant** (the default), rated cards earn a tier: a coloured sash across the corner and a glow that grows with the score. **Minimal** draws neither.

| Tier      | Rating    |
| --------- | --------- |
| Bronze    | 5.0 - 6.4 |
| Silver    | 6.5 - 7.4 |
| Gold      | 7.5 - 8.4 |
| Diamond   | 8.5 - 9.4 |
| Legendary | 9.5 - 9.9 |
| Perfect   | 10.0      |

Below 5.0 a card has no tier. Silver to Legendary add a slow sheen, Diamond adds sparkles, and Legendary and Perfect add a ring that turns around the card. Scene, performer and studio pages show the same tier next to the rating.

### Card customiser

![The card customiser, scene card and performer card](https://github.com/ordureconnoisseur/stash-refract/releases/download/media-assets/refract-card-customiser.jpg)

**Settings > Interface > Refract > Card customiser** puts everything that changes how cards look around a live preview card.

- Click any part of the preview to change it. On a scene card, the rating, tier ribbon, studio logo, duration and performers can each be shown or hidden, and the top corners can swap sides. A row of looks gives you ready-made layouts.
- **Scene code** (off to start with) shows a scene's code, such as a release number, before the title, beside the counts or in place of the title. Scenes without a code show nothing extra.
- On a performer card, choose which stat pills sit on the front and on the back (rating, age, height, career, O count, scenes and more; the back can also show images, galleries, groups and tags), and a look for the back: Dossier, Gallery or Mirror.
- **Performer card style** and **Scene card style**: Refract or Classic.
- **Rating flourish**: Extravagant or Minimal.
- **Performer popover**: what hovering a performer on a scene card shows, their name or their card.
- **Image card title**: Shown or Hidden. The title under each picture in image lists and galleries (a picture with no title shows its file name there).
- **Rating system**: Decimal or Stars. This is Stash's own setting, so it changes ratings everywhere.
- **Shuffle** swaps the preview to a different scene and performer, and **Plain card** shows the worst case: no studio, no rating, an unrated performer.
- **Reset card customiser** puts every card setting back to how Refract ships it.

### Text size and favourite hearts

- **Text size**: Standard, Larger or Largest. Makes text larger on pages, panels, menus and dialogs. Cards keep their size, because their text is drawn to fit the card.
- **Favourite hearts**: Shown or Hidden. Hearts float on favourite cards of every kind, studios and tags included. Hiding them keeps the favourite.

### Lite mode and reduced motion

- **Lite mode** turns off the frosted backgrounds, the glow behind a card under the pointer, and the card tilt. Animations that run all the time stop: tier animations (the colours stay) and the beating favourite heart on Classic cards. Pictures stay as sharp as without lite, and less is kept in graphics memory on the pages and lists Refract draws itself. Those pages also do next to no work while nothing on them moves. Hover effects, shadows and the performer carousel stay. Worth trying if the home page scrolls roughly in Chrome, Edge or Brave, or on a computer with little graphics memory.
- If your system asks for reduced motion, Refract follows it: tier animations stop (the colours stay), hearts stand still, cards no longer animate in, and the group sleeve swaps covers without turning.

### More settings

- **Help button**: brings back Stash's Help (?) button, which Refract hides.
- **The Suggestion Box** holds options people asked for:
  - **Studio banner**: the studio's logo above the scene title instead of its name.
  - **Hide the player's centre controls**: removes the back, play and forward buttons over the player.
  - **Extra player keys** (on by default): the speed, frame and marker keys on a scene's page.
  - **Custom logo**: your own picture in the navbar's home button, from a link or pasted in as text.
  - **View-mode minimiser**, **Active-filter chips** and **Group plugins by enabled state**, covered above.

### Plugin compatibility

None of these are needed, but if you use them Refract makes room for them.

**Built to work together**

- [stash-multiview](https://github.com/ordureconnoisseur/stash-multiview): one navbar icon and tray, and your accent on the player page. See [Multiview](#multiview).
- [stash-advanced-rating](https://github.com/ordureconnoisseur/stash-advanced-rating): its rating trigger, favourite toggle and rating dialog are restyled, and on the scene page the tier chip opens both Refract's star row and the plugin's own panel.

**Kept working on Refract's pages**

- **Stash TV**: the scene page and scene list keep their place and your edits while it is installed.
- **Stash Curator**: the rows it adds still show on the home page.
- **Performers Toolkit**: its line under the name and its at-a-glance row show on Refract's performer page.
- **Performer Image Search**: its Search Images button sits on the line under Edit and Auto tag on Refract's performer page.
- **SFW Switch**: the pictures Refract draws itself (the card grids, the home rows, the pictures on its own pages) blur with Stash's, a card under the pointer comes back sharp unless **Never Unblur on Hover** is on, and switching it off brings them back without a reload.
- **Image Blackout**: Refract's own pictures are hidden with Stash's. The cards stay, with their names and counts, and still open.
- **Content Banners**: its banner fills the top band of Refract's performer, studio, tag and group pages, behind the name and buttons.
- **StashGifs**: its bottom bar sits above the phone dock. Other plugins can read the dock's height from the `--refract-dock-h` CSS variable on the page root (0px where there is no dock).
- **Stash Performer Image Cropper** and the tag image cropper: the crop button comes back every time you open Stash's form. For a performer that is **Use Stash's form** on Refract's edit page, or set **Edit opens** to Stash's form.
- **Ascension**: its rank badge is restyled to sit on the card, and the performer page's ranking uses its rank. **Ascension match history** (on by default) shows its Match History and Past Matchups on the performer page; turn it off in Refract's settings and the page gets that room back. Ascension keeps recording matches either way.
- **Performer Tags Overhaul**: its grouped tag panel shows on Refract's performer page in place of Refract's own tag row.
- **Performer Tag Based Supporting Images**: its image column keeps its room on Stash's performer page (with Refract's performer page turned off), so nothing slides under it.

**Restyled to match**

- Navbar buttons from **Binge**, **DiceR**, **SFWSwitch**, **stashNotifications** and **StashInteractiveTools**.
- **flexibleDateInput** (the date picker), **stashGlobalSearch**, **FastTagger**, **ThumbPreviews**, **Tag Sidebar**, and the **Edit Tags Overhaul** and **Details Tags Overhaul** plugins.

If a plugin's panels or dialogs look out of place, [open an issue](https://github.com/ordureconnoisseur/stash-refract/issues) with its name.

## Install

1. In Stash, go to **Settings > Plugins > Available Plugins** and click **Add Source**.
2. Paste this URL:
   ```
   https://ordureconnoisseur.github.io/plugins/main/index.yml
   ```
3. Refresh the list, find **Refract Theme** and install it.
4. Reload the page. Refract applies itself, and its settings are in **Settings > Interface**, in the Refract section.

Updates arrive through Stash's own plugin updates.

## Compatibility

- **Stash**: 0.27 or later. Refract draws a page only where your Stash lets a plugin take it over: the scene and performer pages need 0.28.1 or later, and the tag and group pages need 0.32. On an older Stash the switch in settings says so, and you get Refract's restyle of Stash's own page. Choosing card pictures needs 0.28 or later, for custom fields.
- **Browsers**: Chrome or Edge 105+, Safari 15.4+, Firefox 121+. Refract relies on the CSS `:has()` selector, so older browsers get partial styling. The one-piece card lists use WebGL and fall back to the normal list without it.
- **Dark only.** There is no light mode.

## Support

Free, and staying that way. If it has earned a place in your setup and you feel like chipping in, there is [GitHub Sponsors](https://github.com/sponsors/ordureconnoisseur) and [Ko-fi](https://ko-fi.com/ordureconnoisseur).

Current goal: an Apple Developer Program membership (99 USD a year). That is the one thing standing between the iOS ports of binge and multiview and a build that lasts longer than seven days on someone else's phone.

Bugs and requests go in [Issues](https://github.com/ordureconnoisseur/stash-refract/issues).

## Credits

- The performer **Edit Tags** tab's image and description popup was inspired by [Performer Tags Overhaul](https://github.com/RollainKraus/stash-plugins) by RollainKraus.

## License

[AGPL-3.0](./LICENSE)

## AI disclosure

Refract is built with heavy use of AI tools for auditing, debugging and refactoring, and most of the project's written content (this README, the plugin descriptions and the release notes) is AI-generated.
