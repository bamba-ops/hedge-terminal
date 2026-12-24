# Design System & UI Guidelines (V2)

> **Source of Truth**: Extracted from `https://openbot.run/fr` in [`taste/openbot-run/index.html`](../taste/openbot-run/index.html).
> **Stitch Project**: `Hedge Terminal V2` (`projects/12368797739688278477`) · Design System: `assets/9315594885228284470`
>   - `/login` (Desktop Refined): `5535003e38114b0c962b7b803cf1007e` · (Mobile): `b82a6cd3d449482e9f245097fc0a3035`
>   - `/` Admin Overview (Desktop Refined): `790c064da48043d39968b63ce0463b5c` · (Mobile): `751d82c33a4049c9a0ca0ecd79babfb7`
>   - `/challenges` (Desktop): `b13b6a2667a8481ba0513c0dd65610cb`
>   - `/payouts` (Desktop): `dcac3e5e72b74442bbe73a32c4a6ced8`
>   - `/daily` (Desktop): `b0947cbb7a754db5afea019cc6b83ee3`
>   - `/settings` (Desktop): `5b2abb11d2f34e1890606db797bd3356`
> **Language**: **100% English** (`en-US`, `USD`).
> **Responsive & Theme**: Fully responsive (**Desktop + Mobile**) with **System preference by default** (`defaultTheme="system"`, `enableSystem`) and manual **Dark / Light Mode** toggle with circular View Transitions reveal (`next-themes`).

## 1. Visual Direction
Tactile warm-charcoal dark workspace with crisp light pill CTAs, subtle 8% white hairlines, generous 28px bento surfaces, and four flat grid-lined pastel accent surfaces (`#d6adf2`, `#61c985`, `#e3b866`, `#74b9ff`) paired with `#141414` ink.

## 2. Color Tokens
### Dark Mode (Default — from `taste/openbot-run`)
| Role | Token | Value | Usage |
| :--- | :--- | :--- | :--- |
| Ground | `--bg-ground` | `#1a1a1a` | Main page canvas |
| Surface (Bento) | `--bg-surface` | `#212121` | Primary cards, panels, sidebar (`28px` radius) |
| Surface Raised | `--bg-surface-raised` | `#242424` / `#2a2a2a` | Controls, hover & active pills |
| Inset | `--bg-inset` | `#141414` | Nested frames, KPI sub-tiles, table headers |
| Primary Ink | `--ink-primary` | `#ffffff` | Display headings, key numerals |
| Body Ink | `--ink-body` | `#dcdcdc` | Body copy, table values |
| Muted Ink | `--ink-soft` | `#979797` | Captions, metadata, timestamps |
| Hairline Border | `--border-line` | `rgba(255, 255, 255, 0.08)` | All card & control borders |
| Top Highlight | `--inset-highlight` | `inset 0 1px 0 rgba(255, 255, 255, 0.06)` | Top edge of bento cards |
| Primary Action | `--action-bg` / `--action-ink` | `#f0f0f0` / `#141414` | Pill CTAs (`999px` radius), hover `#ffffff` |

### Light Mode (Harmonized Counterpart)
| Role | Token | Value | Usage |
| :--- | :--- | :--- | :--- |
| Ground | `--bg-ground` | `#f5f5f3` | Warm off-white canvas |
| Surface (Bento) | `--bg-surface` | `#ffffff` | Primary bento cards (`28px` radius) |
| Inset | `--bg-inset` | `#efefec` | Nested tiles & table headers |
| Primary Ink | `--ink-primary` | `#141414` | Headings, key numerals |
| Body Ink | `--ink-body` | `#3a3a3a` | Body copy |
| Muted Ink | `--ink-soft` | `#6e6e6e` | Captions, metadata |
| Hairline Border | `--border-line` | `rgba(20, 20, 20, 0.10)` | Card & control borders |
| Primary Action | `--action-bg` / `--action-ink` | `#141414` / `#f5f5f3` | Dark pill CTAs in light mode |

### Four Signature Pastel Surfaces (Both Themes — always with `#141414` ink & 20px hairline grid)
- **Mint** `#61c985`: Adjusted Profit / Positive highlights / Funded status
- **Lavender** `#d6adf2`: Evaluation / Traders / System highlights
- **Amber** `#e3b866`: High-Impact News / Pending Payouts / Capital Debt
- **Sky** `#74b9ff`: Daily & Monthly Averages / Synced status

## 3. Typography
- **Sans**: `Inter` (`400` body, `500` controls/pills/tabs, `600` headings & KPI numerals).
- **Mono**: `JetBrains Mono` (`500`/`600`, `10px` uppercase `+0.06em` tracking for micro-badges & counters like `01 / 06`, plus `tabular-nums` on all financial figures).
- **Display tracking**: `-0.035em` to `-0.04em` on headings and large currency figures.

## 4. Geometry, Motion & Guardrails
- **Radii**: `999px` on buttons/chips/pills, `28px` on main bento cards, `18px` on inner tiles/frames, `14px` on inputs & small controls.
- **Motion**: `160ms ease` on interactive colour/border/transform states; `720ms cubic-bezier(0.22, 1, 0.36, 1)` for subtle blur-6px + 10px rise entrances; always respect `prefers-reduced-motion`.
- **Avoid**: pure black `#000` grounds, blue-tinted slates, sharp corners on cards, neon glow borders, weights above `600` on body copy.
