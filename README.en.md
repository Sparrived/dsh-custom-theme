<div align="center">

# 🎨 DSH Custom Theme

**Elevate DeepSeek Harness with Bespoke Visuals and Modern Interactive Experiences**

User CSS Themes · Multi-Zone Wallpaper Workbench · Cosmic Particle Reasoning Slider · Line Spacing · Working Status Effects

[![npm version](https://img.shields.io/npm/v/dsh-custom-theme.svg?style=flat-square)](https://www.npmjs.com/package/dsh-custom-theme)
[![license](https://img.shields.io/npm/l/dsh-custom-theme.svg?style=flat-square)](https://github.com/Sparrived/dsh-custom-theme/blob/main/LICENSE)
[![DSH Compatibility](https://img.shields.io/badge/DSH-0.2.1+-blue.svg?style=flat-square)](https://github.com/deepseek-ai/dsh)
[![Tests](https://img.shields.io/badge/tests-node%20--test-brightgreen.svg?style=flat-square)](#-testing--verification)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](https://github.com/Sparrived/dsh-custom-theme/pulls)

**English** | [简体中文](README.md)

</div>

---

## 🌟 Overview

DeepSeek Harness natively provides only three fixed appearances: Light, Dark, and System, without an extensible user-facing styling system. **dsh-custom-theme** brings comprehensive visual personalization, comfort-oriented line spacing, and dynamic interactive enhancements to both the DSH Desktop application and the Web GUI:

- 🎨 **User-Editable CSS Theme Directory**: Drop any `.css` stylesheet into the theme folder for instant hot-reloading; includes bundled **Atom One Dark**, **Monokai Pro**, **Gov**, **Claude**, and **Prism** presets.
- 🖼️ **Multi-Zone Wallpaper Workbench**: Segment the window into 6 distinct interactive visual regions (Global Viewport, Window Bar, Sidebar, Conversation Stream, Composer Seat, Dock Panel) with independent image, cover/contain sizing, positioning, opacity, and Gaussian blur controls.
- 🌌 **Multi-Theme Reasoning Slider**: Replaces plain model menu rows with an interactive particle physics slider featuring **Codex Starfield**, **DeepSeek Abyssal Whale**, **Gemini Dot Matrix**, **Claude Terracotta Spark**, and **MiniMax Voiceprint** visual themes.
- ✍️ **Conversation Line Spacing**: Fine-tune conversation line spacing under Settings → Theme & Background → Typography. Font families and sizes are configured in the built-in General settings.
- 🏷️ **Custom Branding & CSS**: Replace the sidebar brand (wordmark, mark) and the welcome header (headline, badge, mark) outright, with three verbatim stylesheet boxes and stable `data-dct-*` hooks.
- 💬 **Working Status Phrases & Shimmer Effects**: Rotate custom thinking phrases (e.g., "Deep-diving...", "Roaming the stars...", "Pondering...") with adjustable intervals; choose from Official sweep, Matte shimmer, Rainbow spectrum, Static, or Hidden modes.
- 🧠 **Automatic Reasoning Level Patching for 3rd-Party Models**: Automatically equips custom/third-party models in `cordis.patch.yml` that declare no effort levels with `off / low / high / max` controls, complete with byte-for-byte backup and rollback safety.
- 🔥 **Start-Page Usage Heatmap**: Shows the last 26 weeks of local session usage in one card between the greeting and the composer — six stat cells (cache hit rate included) above a 26-week heatmap labelled by month and weekday, with an intensity legend; switch between All / 30d / 7d or turn it off independently.
- ⚡ **Inference speed**: Request a service tier for selected OpenAI / Codex routes. Use the lightning button in the model menu to override it for one session without changing reasoning effort.

---

## 📸 Visual Showcase & Features

### 1. Modernized Settings Panel & Theme Engine

In **Settings → Theme & Background (主题与背景)**, an intuitive card-based layout lets you manage color schemes, custom CSS palettes, and appearance options with zero configuration hassle.

<div align="center">
  <img src="docs/images/card-themes.png" alt="Theme and Line Spacing Settings" width="760" />
</div>

#### Prism: More Than a Palette

Choose a preset under **Settings → Theme & Background**: [Prism](themes/prism.css) for mist/ink violet, [Prism Obsidian](themes/prism-obsidian.css) for cool crystal/obsidian, or [Prism Alabaster](themes/prism-alabaster.css) for warm paper/charcoal. **Accent colour**: the row below the theme picker replaces only the action colour (buttons, links, focus ring) with a preset swatch or any colour you pick from the wheel that closes the strip — the wheel then wears that colour — while the canvas and text ladder stay the theme's. A pale pick is darkened until it still reads, and a dark one is lifted the same way; *Follow the theme* restores the theme's own colour.

#### A pixel companion on the composer

![The pixel companion on the composer](docs/images/prism-pet.png)

A 16×16 pixel cat stands on the composer's top edge: it breathes gently and blinks every few seconds at rest, and sits up with a quicker sway once you click into the input. On a new-session page with the heatmap on, it waits at the heatmap's top-right corner and hops down onto the composer once the page settles. Its colours follow the active theme, and it never takes the pointer. Under **Settings → Theme & Background → Creative components** you can switch it off and slide it along the edge (right-hand side by default).

Each preset follows the DSH appearance preference and shares the same composer focus frame, session selection rail, button feedback, and short model-menu and settings-panel fades. Reduced motion removes the animations without hiding states. Select **Follow the built-in theme** to revert.

Entering the composer by mouse or keyboard draws an accent ring from the top middle outwards along both rounded edges until it closes at the bottom; leaving erases both sides from the top down, ending at the bottom. Under **Theme & Background → Theme & Colors**, turn the animated ring off (on by default; the static focus indicator remains) or set its retraction delay to 0.0–1.0 seconds (default: 0.3). Moving focus inside the composer does not replay it. Settings controls and session rows briefly accent their outlines on keyboard focus.

Normal runs receive no extra animation. Native approval, question, and plan-review cards show one 1.4-second amber sweep across their headers, followed by a static outline. Terminal turn failures retain a static red edge, so revisiting history does not replay animations.

If your installed plugin does not bundle these presets yet, drop the desired CSS above in your theme folder and refresh the theme list. Interaction design is inspired by [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism); the styling is implemented for DSH.

#### Bundled Themes in Action

<table>
  <tr>
    <td align="center" width="50%">
      <b>Atom One Dark</b><br />
      <img src="docs/images/chat-one-dark.png" alt="Atom One Dark Preview" />
    </td>
    <td align="center" width="50%">
      <b>Monokai Pro</b><br />
      <img src="docs/images/chat-monokai-pro.png" alt="Monokai Pro Preview" />
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <b>Gov Terminal Dark</b><br />
      <img src="docs/images/chat-gov.png" alt="Gov Theme Preview" width="80%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Claude · Light</b><br />
      <img src="docs/images/chat-claude-light.png" alt="Claude Light Preview" />
    </td>
    <td align="center" width="50%">
      <b>Claude · Dark</b><br />
      <img src="docs/images/chat-claude-dark.png" alt="Claude Dark Preview" />
    </td>
  </tr>
</table>

---

### 2. Multi-Zone Wallpaper Workbench

The interface is deconstructed into 6 dedicated zones. You can paint a panoramic background across the entire window or configure bespoke wallpapers and frosted glass effects for individual panels.

<div align="center">
  <img src="docs/images/card-backgrounds.png" alt="Wallpaper Workbench" width="760" />
  <p><i>Click any region in the interactive window wireframe to adjust wallpaper image, opacity (0%–100%), and blur (0px–20px)</i></p>
</div>

#### Multi-Zone Real-World Rendering

Wallpapers are rendered through isolated `::before` pseudo-element layers, decoupled from the DOM layout flow. **Text contrast remains crystal-clear, and message streaming never incurs unnecessary repaints** — with one exception: the window bar is painted on the element's own background layers and creates no stacking context, so the popovers DSH mounts there (the background-jobs dropdown, for one) always stay above the conversation:

<div align="center">
  <img src="docs/images/shot-bg-zones.png" alt="Multi-Zone Wallpapers Live" width="820" />
</div>

---

### 3. Cosmic Starfield & Deep-Sea Reasoning Slider

In the model selector menu, the default static effort row is upgraded to an interactive, animated particle physics slider.

<div align="center">
  <img src="docs/images/reasoning-slider-showcase.png" alt="Reasoning Slider in Model Menu" width="820" />
</div>

<div align="center">
  <img src="docs/images/reasoning-slider-closeup.png" alt="Codex Starfield Slider Closeup" width="360" />
  <p><i>Codex Starfield: 22 phase-decorrelated drifting particles, nebula gradient fill, and dynamic energy ambience</i></p>
</div>

<div align="center">
  <img src="docs/images/reasoning-slider-minimax.png" alt="MiniMax voiceprint slider at every level, light and dark" width="820" />
  <p><i>MiniMax Voiceprint: a wave that swells from a murmur at the left to full height at the right, with the knob as its playhead; at the louder levels a cool halo (violet to cyan) blooms behind it, pixels fly off it, and the knob's gradient ring lights up</i></p>
</div>

- **Five Aesthetic Themes**: Switch between **Codex Starfield**, **DeepSeek Abyssal**, **Gemini Dot Matrix**, **Claude Terracotta Spark**, and **MiniMax Voiceprint**.
- **Silky Interactions**: Smooth continuous drag, magnetic tick-snapping, and full keyboard navigation (`Arrow keys` for steps, `Home`/`End` to jump).
- **Universal Sync**: Maps transparently across `off`, `low`, `high`, and `max`, directly updating the underlying model execution context.

#### Inference speed, independent of reasoning effort

1. Enable **Inference speed** in Plugins, then open **Settings → Theme & background → Creative components → Inference speed**. The allowlist starts empty. No requests change by default.
2. Choose a configured provider and explicitly select one model or **All compatible models**. For shared gateways, prefer specific Codex models. Click **Add**, set the default and overrides, then **Save**. Changes begin with the next request.
3. Click the bolt beside the reasoning label to cycle **Standard (outline) → Fast (solid) → Ultrafast (double) → Standard** without leaving the model menu. Returning to the configured tier clears the session override. Without the slider, click the standalone inference speed row instead.

Fast and Ultrafast give the bolt and knob a matching pulse and play ambient effects such as MiniMax voice bars at 1.5× and 2× their usual rates. These are animation rates, not speed or billing guarantees. Reduced motion keeps the distinct icons without adding motion or accelerating the slider.

| Preference | Root JSON field | Meaning |
| --- | --- | --- |
| Standard (initial tier) | Remove `service_tier` | No express service requested. Legacy `default` values also resolve to Standard. |
| Fast | `"service_tier": "priority"` | May consume more quota |
| Ultrafast (experimental) | `"service_tier": "ultrafast"` | Only some Codex services support it. May be rejected or consume more quota |

Within the allowlist, precedence is **session > model > provider > allowlist default**. Inherit falls through to the next rule. A session override follows that live session across eligible routes and ends when the session is released, the row is unloaded or the Host restarts. This is a **request preference**, not the actual tier: AMKR account policy may override it. The plugin does not select accounts, manage billing, or alter models, effort, prompts or headers.

Tested on DSH `0.3.0-rc.4` with pi-ai `1.9.0`: `openai-responses`, `openai-completions` and native `openai-codex-responses` (including WebSocket). Only marked Agent Loop inference calls qualify. The adapter uses internal interfaces; detected incompatibilities leave requests unchanged and raise a warning.

**Moving from DEP:** update `dsh-extra-prompt` and this theme together so only one bundle declares `extra-service-tier`. Keeping that id preserves the allowlist, defaults and row switch. DEP is optional and continues to own audio replay.

---

### 4. Working Status Phrases & Shimmer Effects

When the AI model enters deep thought or runs tools, the working label transforms into a delightful, expressive display.

<div align="center">
  <img src="docs/images/card-working.png" alt="Working Text and Effects Settings" width="760" />
</div>

- **Phrases Rotation**: Provide multiple custom lines, automatically rotating at your chosen interval (1.2s to 4s).
- **Visual Effects**:

| Effect Mode | Visual Appearance | Description |
| :--- | :--- | :--- |
| **Official** | Default blue-white sweep | Preserves DSH's clean standard sweep animation |
| **Matte Shimmer** | Solid text color with tinted band | <img src="docs/images/shot-work-shimmer-matte.png" height="28" /> Elegant and subtle |
| **Rainbow Spectrum** | Continuous chromatic wave | <img src="docs/images/shot-work-shimmer-rainbow.png" height="28" /> Vibrant and luminous |
| **Static** | Solid steady color, no animation | Distraction-free, zero animation overhead |
| **Hidden** | Collapsed bar | Completely hides visual bar while preserving screen reader accessibility |

---

### 5. Custom Branding: Sidebar Brand & Welcome Headline

A new **🏷️ Custom branding** card replaces the brand block in the sidebar's top-left corner and the welcome header with your own — no shell source changes involved.

| Region | What can be replaced | Left empty |
| :--- | :--- | :--- |
| **Sidebar brand** | Brand text (replacing the official `deepseek HARNESS` wordmark) | The official wordmark |
| | Brand mark image address (http/https or a `data:` picture) | The official whale mark |
| **Welcome header** | Headline text (replacing the official one) | The official headline |
| | Badge text (replacing the preview badge) | The official badge |
| | Mark image address (replacing the swimming whale) | The official swimming whale |
| **Custom CSS** | Sidebar brand / Welcome header / Page — three boxes | No rule is injected |

- Every field applies **as you type**, with no restart; clearing a box restores the official surface (to hide one, write `display: none`).
- The three stylesheet boxes are injected **verbatim**, in the order brand → headline → page, into this plugin's own `<style>`: target one region with its hook, or reach the whole app from the page box.
- The regions are located by their shell class-name suffixes (the brand block by `_brandIdentity`, the headline row by walking up from the preview badge inside it) and then marked with stable attributes, so a shell rebuild that rehashes its class names does not break your rules:

| Hook | Points at |
| :--- | :--- |
| `[data-dct-brand]` | The sidebar brand block (mark + wordmark) |
| `[data-dct-hero]` | The welcome headline row (headline + badge) |
| `[data-dct-hero-badge]` | The preview badge beside the headline |
| `[data-dct-brand-mark]`, `[data-dct-brand-name]` | The brand mark and wordmark you replaced |
| `[data-dct-hero-mark]` | The welcome mark you replaced |

For example, hiding the badge and turning the wordmark into a gradient, right inside the matching box:

```css
[data-dct-hero-badge] { display: none; }

[data-dct-brand] [data-dct-brand-name] {
  background: linear-gradient(90deg, #4f8cff, #a06bff);
  background-clip: text;
  color: transparent;
}
```

The same hooks are available in your own theme CSS (`themes/*.css`).

---

### 6. Start-Page Usage Heatmap

A standalone "Usage overview" card sits between the greeting and the composer and keeps everything in one card, without tabs: six stat cells (sessions, total tokens with a daily average, active days, cache hit rate, peak hour, top model) above a 26-week heatmap labelled by month and weekday, with an intensity legend. All / 30d / 7d applies to stats, trend, and rankings while the grid keeps its 26-week window; every figure comes from the shell's local session-list projections, with no extra request and no log scan. The card comes after the greeting and before the workspace / mode row.

<div align="center">
  <img src="docs/images/card-heatmap.png" alt="Start-page usage heatmap" width="560" />
</div>

Settings → Theme & background → Heatmap turns the card off on its own; when off it takes no space above the composer. The feature itself is still controlled by the `custom-theme-heatmap` row on the Plugins page.

---

### 7. Advanced Enhancements

| Feature | Details |
| :--- | :--- |
| **✍️ Line Spacing** | Adjusts line spacing on top of the official text size. Configure text and code font fallback lists under DSH General → Text size → More font settings. |
| **🧠 Effort Level Auto-Patching** | Detects 3rd-party models in `cordis.patch.yml` that lack reasoning effort configurations and automatically supplies full `off/low/high/max` controls. |
| **🔥 Start-Page Usage Heatmap** | Draws local session tokens as a 26-week heatmap with overview, recent-trend and model-ranking views, All / 30d / 7d ranges, and an independent off switch. |
| **🔄 Seamless In-App Updates** | Background update checks against npm registries with a one-click upgrade button right inside Settings. |

---

## 📦 Installation & Setup

### Requirements

- **DeepSeek Harness** `0.2.1` or later.
- Compatible with **DSH Desktop** and **DSH Web GUI**.

### Method 1: Via DSH Plugin Manager (Recommended)

1. Launch DeepSeek Harness, and click **Plugins (插件)** in the left sidebar.
2. Search for `dsh-custom-theme` and click **Install**.
3. Restart DSH once; the **Theme & Background** section will appear in **Settings**.

### Method 2: Manual Configuration (`cordis.patch.yml`)

1. Install the package in your active DSH profile directory:
   ```bash
   pnpm add dsh-custom-theme
   ```

2. Register the plugin in `cordis.patch.yml`:
   ```yaml
   dsh-custom-theme:
     themesDir: ~/.dsh/themes
     backgroundsDir: ~/.dsh/backgrounds
   ```

3. Restart DSH Desktop or your `dsh web` service.

---

## 🎨 Authoring Custom CSS Themes

Creating a new theme is as simple as **dropping a `.css` file into the theme directory!**

### Directory Locations

- **Windows**: `C:\Users\<Username>\.dsh\themes\<theme-id>.css`
- **macOS / Linux**: `~/.dsh/themes/<theme-id>.css`

### Theme CSS Template

Simply override the `--dsw-alias-*` custom properties. The plugin extracts the palette and injects it into DSH's native theme runtime, automatically synthesizing matching Shiki syntax-highlighting tokens:

```css
/* ~/.dsh/themes/dracula-pro.css */

/* 1. Light / Default Palette */
:root {
  --dsw-alias-bg-base: #f8f8f2;
  --dsw-alias-bg-subtle: #eaeaea;
  --dsw-alias-brand-primary: #6272a4;
  --dsw-alias-label-primary: #282a36;
  --dsw-alias-label-secondary: #44475a;
  --dsw-alias-border-base: #d1d5db;
}

/* 2. Dark Palette (activates when switching to Dark mode) */
[data-theme="dark"] {
  --dsw-alias-bg-base: #282a36;
  --dsw-alias-bg-subtle: #1e1f29;
  --dsw-alias-brand-primary: #bd93f9;
  --dsw-alias-label-primary: #f8f8f2;
  --dsw-alias-label-secondary: #6272a4;
  --dsw-alias-border-base: #44475a;
}
```

After saving your file, open **Settings → Theme & Background** and click **Rescan (重新扫描)**. Your new theme will appear immediately!

<details>
<summary><b>🔍 Core CSS Custom Property Reference</b></summary>

| Property | Description |
| :--- | :--- |
| `--dsw-alias-bg-base` | Primary window and application background |
| `--dsw-alias-bg-subtle` | Secondary surface background (cards, sidebar, composer) |
| `--dsw-alias-brand-primary` | Main brand accent color (buttons, active states, focus rings) |
| `--dsw-alias-brand-hover` | Brand accent hover color |
| `--dsw-alias-label-primary` | Primary body text color |
| `--dsw-alias-label-secondary` | Secondary and descriptive label color |
| `--dsw-alias-border-base` | General container borders and dividers |
| `--dsw-alias-label-deep-diving` | Working label text color (e.g. "Deep-diving...") |
| `--dsw-alias-label-shimmer` | Shimmer sweep highlight color |

</details>

---

## 🖱️ Desktop tray (runtime patch)

After **every Desktop start** the plugin can inject the tray behavior into the running main process: a themed left-click session popup, the native right-click menu and double-click-to-open, with Unread / Recent / More, New chat, Open and Quit. It is memory-only: no installed file, launch argument, Electron fuse or elevation is touched, the patch disappears with the process, and switching it off restores the official tray immediately.

Requires the official Desktop (its Host is a child of the main process). Injection briefly opens a loopback debug port and closes it as soon as the patch is in place; keep the switch off if you do not accept that one-second window. Independent error badges and arbitrary old CSS are not ported; unread follows official in-memory state. Read [how it works, its security boundary and the real-machine verification](<docs/desktop-tray.md>).

---

## 🏛️ Architecture

`dsh-custom-theme` employs a decoupled two-tier architecture designed for maximum performance:

```
dsh-custom-theme/
├── src/
│   ├── index.mjs                # Host entry: Cordis row, serves /dsh-custom-theme/* routes
│   ├── host/                    # Host implementations (fs storage, AST patcher, updates)
│   ├── themes.mjs               # Pure theme rules (sanitization, MIME sniffing, bounds)
│   ├── effort-levels.mjs        # AST & text surgery on cordis.patch.yml
│   ├── update.mjs               # npm Registry client and cache manager
│   ├── service-tier/            # Independent speed row, session preferences and authenticated API
│   └── client/                  # Browser frontend source (modular CommonJS components)
├── lib/
│   └── client.js                # Bundled frontend module (lazy-loaded by DSH Web GUI)
├── themes/                      # Seeded stylesheets (One Dark, Monokai Pro, Gov, Claude, Prism family)
└── test/                        # Complete test suite: Unit tests + Real Chromium CDP browser tests
```

- **Layer isolation**: The Host uses Node builtins and, for inference speed, DSH-provided `dsh-llm` and `schemastery` peers. The browser uses the shell's React runtime.
- **Additive Toward the Shell**: Custom branding occupies the brand seats the shell itself declares (shadowing the official occupant at a lower priority) and reuses its dictionary lookup — the official artwork is never copied and no shell component is rewritten.
- **Zero Paint Penalty**: Wallpapers run inside isolated pseudo-element stacking contexts with `requestAnimationFrame` batching, maintaining steady 60fps scrolling and streaming.

---

## 🧪 Testing & Verification

Run `node --test test/service-tier.test.mjs` in a DSH terminal to capture final HTTP and WebSocket requests on loopback. Set `DEP_TEST_ROOT` to the DEP checkout to include audio replay. The test uses temporary storage and synthetic credentials, never the live profile. It skips outside DSH when `DSH_INSTALL_DIR` is absent.

```bash
# Run all unit tests and architectural boundary checks
pnpm test

# Run real-browser smoke tests (appearance, repaints, wallpaper persistence)
pnpm run test:browser

# Verify working label shimmer effects in Chromium
pnpm run test:effects
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

Two pieces are ported from [dsh-claude-style](https://github.com/Nwflower/dsh-claude-style) (MIT, © Nwflower): how a clause is read out of a reasoning tail (`src/client/working/phrase.cjs`), and the idea of mounting stylesheets by rank (`src/client/shared/sheets.cjs`).

Feel free to open an [Issue](https://github.com/Sparrived/dsh-custom-theme/issues) or submit a [Pull Request](https://github.com/Sparrived/dsh-custom-theme/pulls) to contribute new themes and enhancements!
