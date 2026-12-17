# Screen Monk — Website

A single, continuous, scroll-driven descent through seven cold mountain scenes,
ending in the only warmth on the entire site: the download. Built as one soul —
no build step, no framework, no dependencies. Vanilla HTML, CSS, and JS.

> The medium is the argument. Six sections of cold and restraint exist so the
> visitor *feels* the calm the app promises before a single feature is named.
> Warmth appears exactly once — when the download button appears.

---

## Run it

Visit the [live product website](https://screenmonkwebsite.vercel.app), or run the static site locally from the repository root:

```bash
git clone https://github.com/srinivasjangiti/Screen-Monk-Website.git
cd Screen-Monk-Website
python -m http.server 8765
# Open http://localhost:8765/
```

The download button opens the [official Microsoft Store listing](https://apps.microsoft.com/detail/9p0zb405dsfr?hl=en-GB&gl=IN). No local installer or application source is required. See the [public product and engineering showcase](https://github.com/srinivasjangiti/Screen-Monk-Showcase).

---

## Structure

```text
├── index.html          # Seven scenes and atmosphere layers
├── privacy.html        # Public privacy policy
├── terms.html          # Public terms of service
├── css/
│   └── style.css
├── js/
│   ├── snow.js         # Two-layer canvas snowfall
│   ├── scene.js        # Scroll, parallax and cross-dissolve
│   ├── audio.js        # Music controls and autoplay fallback
│   ├── focus.js        # Focus-session timer
│   ├── vault.js        # Privacy visualization
│   ├── download.js     # Microsoft Store routing
│   └── main.js         # Boot sequence and accessibility
└── Images/             # Seven scene images
```

---

## How the seven images become one soul

The photographs alone are seven separate slides. Five **persistent, fixed,
non-interactive overlay layers** sit above them all and unify them into one
continuous world:

| Layer | Job |
|---|---|
| `.grade` | Cool color grade over every image; eases back when warmth arrives |
| `.vignette` | Soft falloff to the `--void` ground at every edge |
| `#snowBack` / `#snowFront` | Two-depth canvas snow across the whole site, melting to nothing on scene 7 |
| `.grain` | Subtle animated film grain |
| `.letterbox` | Thin cinematic bars during the journey, gone at peak and return |

A soft **dark plate** sits behind the headline + lede on scenes 2, 3, 5, and 7
where the photograph can otherwise wash out white text (bright snow, sunrise,
sky). It's a radial gradient, not a card, and only barely visible when not
needed.

Between scenes, the background plates **cross-dissolve** (film-style opacity
hand-off, not a hard cut) and **parallax-drift** opposite to scroll. Copy
reveals in a slow staggered cascade per section. There is never a frame where
the screen is empty or jarring — the descent is continuous.

---

## Interaction

- **Scroll** — the only navigation. Smooth, native, never scroll-jacked.
- **Right-rail dots** — jump to any chapter; the active one is tracked live.
- **The Bowl (scene 5)** — click to ring a synthesized Tibetan singing bowl
  (Web Audio, no files), then a full-screen 25:00 focus veil descends. The
  mountain waits; you choose when to begin. `Esc` ends the session early; at
  0:00 a softer three-note chime plays and the veil lifts on its own.
- **Music toggle (top-right)** — one ambient track looping across the
  whole site. On by default. Honors browser autoplay policy honestly:
  if the browser blocks autoplay, the button visibly switches to a
  "tap to start" state (gentle ping) and a small "scroll or tap to
  start the music" hint appears at the bottom of the page. The first
  scroll, click, tap, or keypress anywhere on the page wakes the
  music up — the hint disappears, the button fills in. A transparent
  full-page click target sits behind the UI to catch any tap that
  doesn't land on a control. `prefers-reduced-motion` users get it
  off by default to respect their system preference.
- **Keyboard** — `Shift+↑/↓` or `PageUp/Down` step between scenes.

---

## Download links — Microsoft Store routing

All download configuration lives at the top of **`js/download.js`**, in the `CONFIG`
object, routing users to the official Microsoft Store listing:

```js
var CONFIG = {
  storeUrl: "https://apps.microsoft.com/detail/9p0zb405dsfr?hl=en-GB&gl=IN",
  supportingText: "Official Microsoft Store",
  // ...
};
```

On non-Windows platforms, a gentle on-brand note explains that Screen Monk is built
for Windows, while the Store link remains active and accessible.

---

## Tests

A Playwright smoke test at `test/pw-final2.cjs` exercises the preloader,
each scene, the brand, the warm section's layout, the snow visibility /
melt, the sound toggle, the bowl strike target, and the cross-dissolve
smoothness. It writes one screenshot per scene next to the test file.

```bash
# 1. serve the site (the test expects port 8765 by default;
#    override with SCREEN_MONK_TEST_PORT if you use a different one)
python -m http.server 8765 --bind 127.0.0.1   # from the project root

# 2. in another shell, from the repository root:
node test/pw-final2.cjs
```

Exits `0` on success, `1` on assertion failure, `2` on a thrown error.

---

## Privacy & performance notes (true to the product)

- **Background music is one local MP3** (`[no copyright music] 'In Dreamland '
  background music.mp3`, ~2.6 MB), looped across the whole site. Served
  from the same origin — no CDN, no third-party audio host.
- **Snow renders on two canvases** sized to viewport, density proportional to
  screen area, clamped. Halved on phones. Pauses when the tab is hidden.
  Reduced-motion users get a single static dusting and no rAF at all.
- **Images lazy-load** as each section approaches the viewport; the first two
  preload during the intro so the descent never stalls.

---

## Accessibility

- Every scene is a semantic `<section>` with an `aria-label`.
- The rail is a real `<nav>`; the bowl is a real `<button>`; the focus veil
  is a real `role="dialog"` with `aria-modal` and an `aria-live` countdown.
- `prefers-reduced-motion: reduce` strips all animation, reveals copy
  immediately, freezes the snow to one frame, leaves the music off by
  default, and switches scroll to instant.
- Keyboard navigation for the chapters (`Shift+↑/↓` or `PageUp/Down`), the
  music toggle, the bowl, and the focus timer (`Esc` to exit).
- Color contrast on text meets WCAG AA against the graded dark backgrounds.

---

## What it deliberately is *not*

No exclamation marks. No streaks or badges. No "boost your productivity"
language. No card-grid features. No rounded pill buttons with drop shadows.
No emoji. No gradients-on-blobs. Restraint is a design decision, not a gap.

---

## Security & deployment hygiene

The site ships with security headers as `<meta http-equiv>` tags in
`index.html`, `privacy.html`, and `terms.html` (CSP, X-Content-Type-Options,
Referrer-Policy, Permissions-Policy), paired with HTTP response headers and
clean-URL redirects (`/privacy`, `/terms`, and legacy `/privacy-policy` &
`/sign-in` redirects) in `vercel.json`.

When deploying, **do not upload these folders to production**:

- `test/` — Playwright smoke tests; dev-only, contains debug paths and
  hard-coded localhost ports.
- `.bug-review/` — screenshot dump from a past review pass; not for the
  public web.
- `node_modules/` — only needed for the test suite, never for serving.

The official distribution for Screen Monk is hosted on the Microsoft Store:
https://apps.microsoft.com/detail/9p0zb405dsfr?hl=en-GB&gl=IN
