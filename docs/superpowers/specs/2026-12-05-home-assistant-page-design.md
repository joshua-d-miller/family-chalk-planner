# 🏠 Home Assistant page (1.5.0 step 5)

**Why:** the family's Home Assistant dashboards (lights, locks, cameras, the thermostat) belong on the same
wall as the calendar, one swipe away, without a second screen or Home Assistant's own menus on the wall.
Shown kiosk-style, Home Assistant's own dashboard menu is hidden, so the board offers the switch between
dashboards itself.

**Goals:** one more page, pinnable and swiped to like Chores or Meals, showing a Home Assistant dashboard full
screen; a row of tabs for the family's other dashboards; the board's security rules allow framing only the
Home Assistant address the admin gave.

**Non-goals:** reading Home Assistant's data or its list of dashboards (no Home Assistant token on the board);
the board drawing its own light switches; signing in to Home Assistant for the family. **Anti-goals:** the
board able to frame any other site; Home Assistant's Settings and other admin pages a tap away on the wall.

## Approaches (Josh picked A)

- **A. The admin lists the dashboards (picked).** An address, then dashboards by name and path; tabs on the
  page switch between them. Works with or without the Kiosk Mode add-on; holds no keys. A new dashboard is
  one line in ⚙️ Settings.
- *B. The board reads Home Assistant's dashboard list:* tabs fill themselves in, but needs a Home Assistant
  token on the board (a key to the whole house) for a list of tabs.
- *C. Keep Home Assistant's ☰:* the add-on's `?hide_sidebar`; nothing to build, but it needs the add-on and
  puts all of Home Assistant's menu (Settings too) on the wall.

## What Home Assistant needs (found, for the guide)

- Home Assistant refuses to be framed by another site unless `configuration.yaml` has
  `http: use_x_frame_options: false`.
- It has no kiosk mode of its own. The Kiosk Mode add-on (HACS) hides its header and sidebar with `?kiosk`.
  Without it, the dashboard shows with Home Assistant's header and sidebar; the tabs still work.
- A board on `https://` can't frame Home Assistant on `http://` (the browser blocks it).
- Each screen signs in to Home Assistant once, inside the page (Home Assistant keeps that sign-in).

## How (decided)

- **⚙️ Settings → 🏠 Home Assistant** card, **admins only** (it widens what the board's security rules
  allow, as 📅 Calendar is admins only). Fields: the address (`http(s)://host[:port]`, nothing after it), and
  up to 8 dashboards, each a name (up to 40 letters) and a path (`/lovelace/0`, `/dashboard-cameras`: starts
  with `/`, no `//`, no address of its own; a `?query` of its own is kept, a `#` is not). Clearing the address turns the page off.
- **Stored** in kv under one key, `{ url, dashboards: { name, path }[] }`; read by anyone signed in (the page
  needs it), changed by admins (`/api/ha-page` added to the rank check's admin list for POST).
- **The page** `/home-assistant` (an app page, in `APP_PAGES` and the CSP's page list). It shows in ☰ Menu and
  can be pinned only once an address and at least one dashboard are set (as 🍎 School lunch appears once a
  menu is added). The frame fills the page under the board's cork, at `<url><path>` with `kiosk` added to
  its query unless the path already has a Kiosk Mode option (`kiosk`, `hide_header`, `hide_sidebar`); Home
  Assistant ignores it without the add-on.
- **The tabs:** a row across the top of the page when there are 2 or more dashboards; the one shown is marked.
  Each screen remembers its last tab (in the browser). One dashboard: no row.
- **The security rules:** with an address set, the app pages' CSP gets `frame-src 'self' <origin>` (the
  origin only, from the stored address). Nothing else changes; without an address there's no `frame-src`
  beyond `'self'`.
- **Swiping:** a swipe inside the frame is Home Assistant's (the board can't see it). The board's Calendar
  button, the dots and the quiet minutes still go back. A tap into the frame counts as use (the window losing focus to the frame): **Josh picked:** the page
  goes back to the calendar after the screen's quiet minutes or 10 minutes, whichever is longer, counted from
  that first tap (the board can't see the taps after it). A screen set to stay on a page (0) stays.
- **Words:** English and Spanish. The card links to a new short section in `docs/user-guide.md` with the
  Home Assistant steps above.

- **The board as the Home Assistant app** *(builder's call)*: the page works the same there; the address
  isn't filled in by itself (a wall paired at the board's own port is another address than Home Assistant's
  panel), and nothing is hidden inside the panel.
- **Sign-in inside the frame** *(to check on hardware)*: browsers keep a framed site's storage apart per top
  site, so Home Assistant's sign-in on the wall is its own, kept for the board; check it holds after a
  restart of the wall's browser.

## Left to the builder

The look of the tabs and the card; the page's icon in the menu (🏠); what the card says when the board is
`https://` and the address `http://` (a warning, still saved); the empty state when the frame can't load
(the browser's own).
