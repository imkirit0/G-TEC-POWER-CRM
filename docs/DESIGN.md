# Design system

Odoo-style product UI in G-TEC colours: the structure is Odoo's (top menu bar, a control panel per screen, flat list / kanban / form views), the palette is G-TEC's. Everything below is in `src/app/globals.css` (`@theme` tokens + `@layer components`) and `src/components/ui.tsx`.

## Layout
- **Navbar** (`.navbar`, 46px, sticky): logo, the main screens inline, then dropdown menus (Resources, Reporting, Configuration), then the systray (`.tray`: search ⌘K, tutorial, alerts, account menu). Where a screen sits is decided in `src/app/(app)/nav.ts`: `group` picks inline vs. a menu, `section` adds a heading inside a menu. On phones the whole menu is one hamburger panel.
- **Control panel** (`.cp`): the white, full-width strip under the navbar. Title and primary action on the left, search / view switcher / pager on the right. `Page` in `ui.tsx` renders it; Leads and the dashboard build their own.
- **Content**: full width, 16px gutter, on the `canvas` grey.

## Type
Geist (via `next/font`), Geist Mono for ids/keys. Saira Condensed (`.wordmark`) only for the G-TEC wordmark and the login page. Body 14px / 1.45, tabular numerals on by default. Scale: screen title 18/600, panel head 13/600, body 13, table header 13/600 sentence case, meta 12–11.5.

## Color
One neutral family (`canvas #f9fafb`, `surface #fff`, `sunken`/`rail #f3f4f6`, `line #dee2e6`, `ink`, `ink-2`, `muted`, `faint`). G-TEC palette from the logo: `brand #014282` (navbar, primary actions, selection, focus, links), `accent #e31e25` (unread badge only). Semantic: `ok`, `warn`, `danger`, `info`, each with a `-soft` tint used for badges and banners. Lifecycle: Enquiry = brand, Prospect = warn, Interested/Enrolled = ok, Dead = muted. To re-skin (e.g. Odoo purple `#714b67`), change the `--color-brand*` tokens.

## Surfaces and elevation
Flat. Resting panels: `.panel` = white + 1px border, no shadow. Floating things (menus, command palette, drawer): `.float` = border + shadow. Radii: controls and panels 4, floats 6. Avatars are 4px rounded squares coloured deterministically from the name.

## Controls
`.btn` 32px (+ `-primary` solid brand, `-quiet` grey fill, `-danger`, `-ghost`); `.input` 32px boxed with a focus ring; `.seg` for view switchers, smart views and tabs (`aria-current="page"` = selected, brand-soft); `.chip` pill badges, `.chip-dot` adds a status dot; `.statusbar` arrow segments for a stage pipeline (`data-state` = `done` / `now` / `won`); `.kcard` kanban card.

## Motion
Only state changes animate: drawer slides in, menus scale from 0.97. No page-load choreography. `prefers-reduced-motion` collapses everything.

## Patterns
- Every number on a dashboard or report is a link to the lead list behind it (`Stat`).
- List screens: active filters show as removable facets inside the search box; secondary filters live in the Filters menu, saved views in Favorites; the pager is `1-20 / 345` with arrows that wrap around.
- Kanban: column title + total, a bar showing the column's share of the board's value, cards with the owner's avatar bottom right.
- Empty states teach (`Empty`: icon, title, hint, action). Loading is a skeleton in the page's shape (`loading.tsx`).
- Phones are formatted `+91 98950 10143`; system-set vs user-set follow-ups are a hollow vs filled dot.
- On phones the lead drawer puts the outcome form first: Call → outcome → Save is three taps on one screen.
- The first-sign-in tour (`src/components/tour.tsx`) points at elements by selector; when you move something it targets, update its `AREAS` entry.
