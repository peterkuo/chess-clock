# Chess Clock

A tactile tabletop mechanical chess clock for iPhone, iPad, Android phones and tablets, and desktop browsers.

Live site: [https://peterkuo.github.io/chess-clock/](https://peterkuo.github.io/chess-clock/) · More apps: [https://peterkuo.github.io/webApps/](https://peterkuo.github.io/webApps/)

## Features

- **Dual oversized rocker paddles** with instant `pointerdown` response, move counters, and tactile press elevation.
- **Synthesized mechanical click sound** (Web Audio API — zero audio files, zero silent keep-alive audio) with **Mechanical switch** and **Soft wood** tones, plus gentle Byo-yomi countdown ticks and a soft timeout bell.
- **180° face-to-face flip** for placing the device flat beside a physical chessboard, Xiangqi board, Go board, or Shogi board. Side-by-side layout automatically adapts on landscape screens and desktops.
- **Built-in presets & custom controls**: Bullet, Blitz, Rapid, Classical **Fischer increment**, and Japanese **Go Byo-yomi** (including optional asymmetric Black time).
- **Mistouch-proof reset** (hold briefly with progress ring or tap twice within 3.5 seconds).
- **Pause & Wake Lock** (keeps the screen awake while running when supported by the browser).
- **Tabular digits & zero jitter** (optional tenths below 20s with reserved width).
- **Deep-link sharing** (`#preset=...` or `#mode=...`) inside Help (`?`).
- **18 languages** with automatic browser-language detection (English fallback).
- **100% offline-ready & zero uploads**: no backend, no accounts, no external runtime CDNs.

## Keyboard shortcuts

- `Space` / `Enter` — Start or switch turn
- `Q` / `ArrowUp` / `ArrowLeft` — Tap top/left (Black) paddle
- `P` / `ArrowDown` / `ArrowRight` — Tap bottom/right (White) paddle
- `Esc` — Pause while running (or close open dialog)
- `M` — Toggle click sound
- `?` — Open Help & Preferences
- `Ctrl+S` / `⌘S` — Download standalone offline HTML

## Browser limits & privacy

All preferences and settings stay in local `localStorage` on your device. No personal data is uploaded or placed in URLs or analytics.

Mobile silent switches and background tabs can mute Web Audio clicks or pause Screen Wake Lock. Use **? → Test click sound** before starting a match.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views under the fixed path `/chess-clock/` with a fixed title and random cache buster. URL parameters, fragments, game states, and actions are excluded. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for updates when opened or reloaded. Installed home-screen apps keep a separate copy and update only when you choose **? → Check for updates and install**.

With the page focused, press `Ctrl+S`, `⌘S`, or choose **? → Download offline HTML** to save a fixed standalone single-file copy that works offline forever without auto-updating.

- **iPhone / iPad**: Open in Safari → Share → Add to Home Screen → Add.
- **Android**: Open in Chrome → `⋮` menu → Install or Add to Home screen.

## Version history

Open Help (`?`) and expand **Version history** while online to open or download older releases with isolated storage.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the repository root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
