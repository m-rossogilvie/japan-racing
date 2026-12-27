# Design review — Shinkō1 Japan season site

Reviewed on the branch `cursor/japan-season-site-9ecd` before the rebuild. Screenshots are the pages as they rendered, at 1440px and 390px.

The brand materials are already right: Figtree, ink `#030000`, charcoal `#3D3C3C`, paper `#F9F7F7`, red `#FE0043`, and 新興 in Noto Serif JP. The problem is that pages were added one feature at a time, so the same brand is used in several different layouts.

## What feels haphazard

**Two different sites in one header.** At 1440px the header is a black poster: wordmark, a centred issue line, a huge red 213, and a horizontal nav. At 390px that collapses to a mark, a Menu button, and a red rule, and the issue line and car number disappear. Desktop and mobile do not share a structure. They share a colour.

![Home at 1440px](design-review/home-1440.png)

![Home at 390px](design-review/home-390.png)

**The type scale is a set of one-off clamps.** Display headlines (`FUJI`, `11 WEEKENDS.`, `FIVE TRACKS.`) use different clamps on the home hero, the race page, and section titles. Kickers are sometimes red, sometimes ink, sometimes tracked small-caps and sometimes not. Body copy, result lines, and chart labels do not sit on one scale.

**There is no page grid.** The home calendar is a custom row (number, date, name, a dense results paragraph). The circuit index is a different row (name and a length pushed to the right). The race page is a loose stack of facts, then whatever the next feature added. Nothing is a 12-column grid that becomes one column. Wide screens leave a long ragged measure. The race list on the home page is hard to scan because qualifying and race copy sit in one undifferentiated block.

![Circuits at 1440px](design-review/circuits-1440.png)

**Components do not match.** Pills (SESSIONS / SHEET / NOTES), red UNCONFIRMED badges, hairline fact lists, black hero panels, and chart controls were each styled for the feature that introduced them. Buttons are sometimes pills, sometimes text links, sometimes a full-width select. Tags are sometimes a red chip and sometimes an outlined chip for the same idea ("derived" versus "unconfirmed").

![Fuji weekend at 1440px](design-review/race-1440.png)

**Page structure changes with the feature.** The home page opens as a black poster, then becomes a paper list. A race weekend opens on paper with a jump bar floating under the header. A dashboard opens as a paper article with a red kicker, a fact list, and then a chart. A reader cannot tell which region is the page title, which is navigation, and which is data.

![Fuji dashboard at 390px](design-review/dashboard-390.png)

**Mobile and desktop were solved separately.** The phone header, the sticky jump bar, the bottom "next" bar, the chart `<select>`, and the segmented controls each have their own breakpoint (720, 860, and ad-hoc wraps). Some controls are 44px and some are not. The jump bar on a race page is a horizontal scroller with a fade, which is a different navigation idea from the header menu.

**Charts sit outside the editorial system.** The dashboard is a long form: headline, six stats, three paragraphs, then controls, then the chart. The chart frame has no shared container, so a race page and a dashboard do not look like the same publication.

## What to keep

- The four brand colours and the self-hosted fonts.
- The newspaper habit: a kicker, a large headline, a hairline rule, and a caption under a figure.
- One red accent, used rarely (the mast rule, the car number), not as a second text colour for every label.
- English and Japanese as the same templates, not a separate layout.

## Screenshots in this folder

| Page | 1440px | 390px |
| --- | --- | --- |
| Home | [home-1440.png](design-review/home-1440.png) | [home-390.png](design-review/home-390.png) |
| Race weekend | [race-1440.png](design-review/race-1440.png) | [race-390.png](design-review/race-390.png) |
| Dashboard | [dashboard-1440.png](design-review/dashboard-1440.png) | [dashboard-390.png](design-review/dashboard-390.png) |
| Circuits | [circuits-1440.png](design-review/circuits-1440.png) | [circuits-390.png](design-review/circuits-390.png) |
