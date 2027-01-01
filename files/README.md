# Color Auto Correction — After Effects Extension (CEP)

Floating panel for color correction (with presets for anime) using After
Effects' native **Lumetri Color** effect and, in looks, the native **Glow** and
**Noise** (lens/film) effects stacked on the same layer, plus the **Grad** tab
with gradient exposure (up to 4 stacked grads, linear or radial) and **My
presets** — complete presets saved by you in the panel.

> **Version 2.9.3** — English interface, messages, errors and documentation
> (protocol prefix `ERROR:`). The top-of-panel **Update extension** button:
>
> - When the panel opens, it checks the public repository
>   `th0nyfx/ColorCorrectionPanel-update` by itself for a new version and shows
>   a notice with **Update now** / **Not now** (the top button is also
>   highlighted with "Update to X.Y.Z"). Clicking **Update extension** checks
>   and, if a new version exists, downloads it, verifies the SHA-256 of each
>   file (`index.html`, `update.js`, `jsx/main.jsx`, `CSXS/manifest.xml`,
>   `README.md`), writes it to the extension folder, reloads `jsx/main.jsx` in
>   After Effects and reloads the panel — without closing AE.
> - If `manifest.xml` changes structure (new CEP parameters, for example), the
>   panel warns you to close and reopen After Effects. If the update fails
>   midway, the previous files are restored.
> - The updater lives in `update.js` and uses the Node embedded in CEP
>   (`--enable-nodejs` and `--mixed-context` in `CSXS/manifest.xml`). After
>   installing this version for the first time, **restart After Effects** so
>   CEP loads Node; from then on, future versions install through the button.
> - Publishing: the `publicar.js` script (outside the extension, in
>   `Documents\ColorCorrectionPanel-update`) reads the version from
>   `index.html`, `jsx/main.jsx` and `manifest.xml`, generates `update.json`
>   and sends everything in a single commit to the repository. The GitHub token
>   lives in `token.txt` in the same folder (not sent to the repository), and
>   the release notes shown in the notice live in `notas.txt`.
> - The panel shows the current version in the subtitle (`v2.9.3`).
>
> v2.9.1 brought preview, intensity and randomization fixes:
>
> - **Panel preview (canvas "after")**: frame capture is now done **directly on
>   the original composition**, asynchronously (`aecGrabPreviewStart(mode)` →
>   read the PNG → `aecGrabPreviewEnd()`), instead of on a copy of the
>   composition (the copy came out black in some cases, such as `-noui` and
>   video/32-bpc comps). During capture, the panel turns off only the
>   extension's effects (`Auto Anime Correction`, `AAC Glow`, `AAC Grain` and
>   `AAC Grad Exposure*` layers, without touching third-party effects) and
>   lowers resolution in `fast` mode (~1000px); at the end everything is
>   restored and the temporary PNG is deleted. If the frame comes out
>   dark/transparent, it retries at full resolution (`full`); if it is still
>   dark, it shows the frame with the "dark frame" warning. A transparent PNG
>   is composited over black. Synchronous `aecGrabPreview()` still exists (now
>   as a shortcut for Start + wait + End).
> - **Consistent preset intensity between preview and AE**: the new
>   `aecApplyState(label, spec, flags)` applies the complete panel state (9
>   sliders + Creative + Vignette + Glow + Grain + grads) already scaled by
>   intensity. **Apply manual adjustments**, **Vary** and **Surprise me** now
>   use this path, and `aecApplyManual` also scales by intensity. After
>   applying something from the panel, moving the intensity slider
>   **reapplies the current state to the selected layer** (with a ~180ms
>   debounce, no extra undo level, and only if the selection stays the same).
>   At 0% intensity, grads/glow/grain drop out and everything returns to
>   neutral.
> - **Surprise me** now picks a look (without repeating the previous one) and
>   randomizes the 9 sliders with a larger amplitude, the extras (Creative,
>   Vignette, Glow, Grain — including adding any that are missing) and the
>   grads (jitter on the look's grads + up to 2 random grads). **Vary** varies
>   the sliders, adjusts active extras and existing grads (and sometimes adds
>   a new extra or grad). Both send the complete state through the current
>   intensity.
>
> v2.9.0 brought 12 new features to the panel and engine:
>
> - **Preset intensity (0–100%)**: the slider at the top blends a preset, look
>   or My presets with neutral — sliders, Creative, Vignette, Glow, Grain and
>   grads by half, for example. In AE: `aecSetIntensity(pct)` /
>   `aecGetIntensity()`.
> - **Larger before/after comparator** in the **Adjustments** tab, with the
>   **Hold to see before** button (release to see after), already including
>   intensity, extra effects and simulated grads.
> - **6 new Anime looks** (category **Anime**, now 22 looks): Shinkai Skies,
>   Sunset Anime, Neon Night, Pastel Candy, Ghibli-like and Cel Shine.
> - **Radial/elliptical grad** (circular light or shadow) and **Invert
>   direction** (rotates linear by 180° or swaps light for shadow in radial).
> - **Favorites ★ and recents**: a star on each card (presets, looks and My
>   presets) stored in the panel, and the 6 most recently applied items as
>   **Recent** chips at the top.
> - **Search by name** in the Presets and Looks tabs (filters presets, looks
>   and My presets together with the category).
> - **Undo** (up to 12 levels): in AE it restores layers, extras and grads; in
>   the panel it restores sliders, active card and grad stack.
> - **Vary** (random variation of the sliders), **Surprise me** (picks a look)
>   and **Read layer** (brings the adjustments already applied on the selected
>   layer and the composition's grads into the panel).
> - **My presets**: rename, duplicate and **Export/Import** presets and grad
>   presets as JSON.
> - **Mini tutorial** on first open (reopen it in **Usage tips**).
>
> v2.8.1 brought a **lighter preview that does not interfere with render /
> pre-render**: frame capture for thumbnails started using **reduced
> resolution** (at most ~1000px wide; 960×540 for 1080p/4K comps), with finer
> polling for the PNG and a new automatic retry if AE does not generate the
> file (in v2.9.1 capture stopped using a copy of the composition and began
> running on the composition itself, with the extension's effects disabled
> only during capture and restored afterwards). The panel **does not capture
> anything while AE is rendering** (render queue / pre-render), spaces out
> queries when unfocused, avoids piling up calls if AE is busy, computes
> thumbnails **only for the visible tab** (the heavier ones in batches, without
> freezing the panel), and the remote diagnostic log is now **off by default**
> (enable it with `?aecdebug=1` or `localStorage.setItem("aecDebugLog","1")`).
>
> v2.8.0 brought **My presets**: save your own complete presets (the 9 sliders
> + the active look's effects — Creative, Vignette, Glow and Grain — + the
> grads applied in AE) and reuse them in the **Presets** tab, with a mini
> preview, one click to apply and **×** to delete. They are stored in the panel
> (`localStorage`, key `aecUserPresets_v1`, up to 24 presets, names up to 28
> characters; saving with an existing name overwrites it).
>
> v2.7.0 brought **Grad Exposure** with a **stack of up to 4 grads** (for
> example, darkening the top and brightening a corner), **temperature** in the
> grad (warm/cool tinting in addition to exposure), **shortcuts** (ND Top, ND
> Bottom, Window Light, Side Flare, Rim Light and Cold Night) and **grad
> presets** (6 built-in + your own, saved in the panel). Five looks
> (**Blockbuster**, **Day for Night**, **Hero Shot**, **Lomo** and **Neon
> Dream**) now come with an embedded grad. v2.6.0 brought the **Grad** tab (an
> `AAC Grad Exposure` adjustment layer with Lumetri + half-plane mask), v2.5.0
> brought the **Looks** tab with 16 cinematic looks (basic Lumetri + Creative +
> Vignette + native **Glow** and **Noise**), v2.4.0 brought the **Presets** tab
> (14 styles) and v2.3.0 brought thumbnails captured from the active
> composition's real frame without the effect. Below is the history of the fix
> for accessing Lumetri properties: v1.x tried to use nested groups (`ADBE
> Lumetri Color-0001` > `ADBE White Balance-0001`) that do not exist; therefore
> the effect was added but no value was applied. The real map was checked in
> After Effects 2026 (26.3).

## Structure

```
ColorCorrectionPanel/
├── CSXS/
│   └── manifest.xml      ← CEP manifest (declares the panel and enables Node for the updater)
├── jsx/
│   └── main.jsx          ← ExtendScript (correction logic)
├── update.js             ← automatic updater (downloads/installs new versions from GitHub)
├── index.html            ← panel interface
└── README.md
```

### Automatic update (v2.9.3)

The panel queries `update.json` at
`https://raw.githubusercontent.com/th0nyfx/ColorCorrectionPanel-update/main/update.json`
(on open and when focus returns after 30 min; without freezing the panel if
offline) and compares the version with the installed one. Installation
downloads the files from `files/...` in the same repository, verifies the size
and SHA-256 of each one, writes them with backup/rollback, and reloads the
script and the panel. Only the whitelisted files above can be updated. To
publish a new version:

1. Update the version in the three places (`PANEL_VERSION` in `index.html`,
   `AEC_VERSION` in `jsx/main.jsx` and `ExtensionBundleVersion`/`Version` in
   `CSXS/manifest.xml`) and write the release notes in `notas.txt`.
2. Run `node C:\Users\Administrator\Documents\ColorCorrectionPanel-update\publicar.js`
   (with the token in `token.txt`, or `--token`, or `GITHUB_TOKEN`). Use
   `--dry-run` to check without sending.
3. The script sends the files and `update.json` in a single atomic commit; your
   friend's panel shows the notice the next time it opens (or when clicking
   **Update extension**).

## Installation (Windows)

1. **Enable unsigned extensions** — required because the extension is not
   signed. Create a `debug.reg` file with the content below and run it by
   double-clicking (confirm the UAC prompt):

```reg
Windows Registry Editor Version 5.00

[HKEY_CURRENT_USER\Software\Adobe\CSXS.9]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.10]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.11]
"PlayerDebugMode"="1"
[HKEY_CURRENT_USER\Software\Adobe\CSXS.12]
"PlayerDebugMode"="1"
```

> Alternative: create the key manually in `regedit` under
> `HKEY_CURRENT_USER\Software\Adobe\CSXS.9` → new String value
> `PlayerDebugMode` = `1`. (Do this for versions 9, 10, 11 and 12.)

2. **Copy the folder** `ColorCorrectionPanel` to:

```
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\
```

or, for the current user (without needing administrator rights):

```
C:\Users\<YourUser>\AppData\Roaming\Adobe\CEP\extensions\
```

3. **Restart After Effects.**

4. Open it from the menu: **Window → Extensions → Color Auto Correction**.

## Usage

- **Update extension** (button at the top, next to the title): checks GitHub
  for a new version and installs it with one click; when an update is
  available, the panel shows a notice on open with **Update now** / **Not
  now**.
- Activate the composition and **select the layer(s)** in the timeline.
- The panel has four tabs:
  - **Adjustments**: quick presets (**Soft**, **Medium**, **Strong**), the
    nine manual adjustment sliders, the **Save preset** field (to create **My
    presets**) and the apply/reset/remove buttons.
  - **Presets**: the **My presets** section (the presets you saved, with
    rename, duplicate, export/import) and the library with 14 color correction
    styles, filterable by category (**Warm**, **Cool**, **Cinema**,
    **Stylized**) and by name.
  - **Looks**: 22 cinematic looks with combined effects (color, vignette, glow
    and grain), filterable by **Anime**, **Cinema**, **Film**, **Lens** and
    **Creative** (and by name) — see the *Looks* section below.
  - **Grad**: gradient exposure (Grad Exposure) with up to 4 stacked grads
    (linear or radial), temperature, shortcuts and grad presets — see the
    *Grad Exposure* section below.
- **Preset intensity**: the slider at the top (0–100%, default 100%) sets the
  strength of everything the panel applies — presets, looks, My presets,
  manual adjustments, Vary and Surprise me: 100% applies the complete state;
  50% leaves the sliders, Creative, Vignette, Glow, Grain and look grads at
  half strength (blended with neutral). The comparator, previews and AE use
  the same math. After applying something from the panel, moving the slider
  **reapplies the current state to the selected layer** (~180ms debounce,
  without creating an undo level, and only if the selection is the same);
  grads applied manually in the Grad tab are not rescaled.
- **Before / After**: in the **Adjustments** tab, the larger frame shows the
  simulated result with the current sliders (and the active card's
  effects/grads). Hold **Hold to see before** (or use the keyboard with the
  button focused) to see the original; releasing brings back after.
- **Favorites and recents**: click **☆** on a card to favorite it (**★**) —
  favorites are stored in the panel (`localStorage`, key `aecFavs_v1`). The 6
  most recently applied presets/looks/user presets appear under **Recent** at
  the top, to reapply with one click (`aecRecents_v1`).
- **Search**: the search fields in the **Presets** and **Looks** tabs filter
  by name and work together with the selected category. Search is shared
  between both tabs.
- **Undo**: the **Undo** button (up to 12 levels) restores the previous state
  of selected layers, extras and grads in AE, and also sliders, active card
  and grad stack in the panel.
- **Vary** and **Surprise me**: **Surprise me** picks one of the 36 looks
  (without repeating the last one) and heavily randomizes the 9 sliders, the
  extras (Creative, Vignette, Glow, Grain — including adding ones the look
  does not have) and the grads (jitter on the look's grads + up to 2 random
  grads). **Vary** makes a smaller variation on the current sliders, adjusts
  active extras and grads and sometimes adds a new extra or grad. Both are
  recorded in **Undo** and follow preset intensity. Use **Undo** to go back.
- **Read layer**: reads the first selected layer (ignoring grad layers) and
  brings the 9 sliders, Creative, Vignette, `AAC Glow` and `AAC Grain` into
  the panel, plus the active composition's grads. With no effect, it fills in
  neutral values and warns you.
- **Mini tutorial**: on first open the panel shows a quick 6-step guide; close
  it with **Got it, let's go** (it does not appear again —
  `aecTutorialSeen_v1`). To reopen it, click **Usage tips** in the footer.
- **Presets with mini preview**: each card shows a thumbnail of how the frame
  would look with that preset. Hover over the card to see the **before** (the
  thumbnail returns to the original image). Click to apply: the sliders update
  to show the preset values and the effect is applied to the selected
  layer(s). The applied preset card is highlighted in blue.
- **Preview based on AE's real frame**: the panel automatically captures the
  active composition's current frame (the **before**, without the extension's
  effects) and uses that image in the thumbnails. Capture is asynchronous and
  performed **directly on the original composition**: the panel calls
  `aecGrabPreviewStart("fast")`, which turns off only the extension's effects
  on the active comp (`Auto Anime Correction`, `AAC Glow`, `AAC Grain` and
  `AAC Grad Exposure*` layers, without touching third-party effects), lowers
  resolution to ~1000px wide and writes the PNG (`saveFrameToPng`, in
  `%TEMP%`). The panel reads the file until it is complete (a transparent PNG
  is composited over black) and calls `aecGrabPreviewEnd()`, which restores
  effects and resolution and deletes the PNG. If the frame comes out dark or
  transparent, it retries at full resolution (`full`); if it is still dark, it
  shows the frame with the "dark frame" warning. No composition is duplicated.
  The panel checks the composition state every ~1.2s when focused (every 3s
  when unfocused), without piling up calls if AE is busy; when opening or
  switching compositions, and when the playhead stops at another time, the
  preview updates by itself. **While AE is rendering (render queue /
  pre-render), no capture is made** and the last preview is kept. The
  **Refresh frame** link forces a new capture right away (if AE is rendering,
  it shows a warning). If there is no active composition (or the AE version
  does not support `saveFrameToPng`), a fallback illustrative scene appears;
  in that case the text below the cards explains why. Thumbnails are computed
  only for the visible tab — looks and user preset thumbnails, which have
  heavier effects, are drawn in batches so the panel does not freeze. Each
  preset simulation is done on canvas and approximates temperature, tint,
  exposure, contrast, tones and saturation.
- **Manual adjustments**: drag the sliders (Temperature, Tint, Exposure,
  Contrast, Saturation, Highlights, Shadows, Whites, Blacks) and click
  **Apply manual adjustments**.
- **My presets**: type a name in the **Save current adjustments as a preset…**
  field (Adjustments tab) and click **Save preset** (or press Enter) to store
  the current adjustments as your own preset; it appears under **My presets**
  at the top of the **Presets** tab — see the *My presets* section below.
- **Reset to default**: zeroes the effect adjustments (Temperature, Tint,
  Exposure, Contrast, Saturation, Highlights, Shadows, Whites and Blacks
  return to neutral, the Creative block and Vignette return to neutral
  values), removes the extra effects `AAC Glow`/`AAC Grain` that the look
  added and removes all `AAC Grad Exposure` layers from the active
  composition (if any exist). The "Auto Anime Correction" effect remains
  applied to the layer. It is also recorded in **Undo**.
- **Remove effect**: removes the "Auto Anime Correction" effect **and** the
  extra `AAC Glow`/`AAC Grain` effects from selected layers, plus the
  `AAC Grad Exposure` layers from the active composition (to undo it for
  good). Effects you added yourself (with other names/brands) are not
  touched. If there are only grads in the composition, they are removed too.
  You can undo it with **Undo** (up to 12 levels).
- **Diagnostics for selected layers**: shows in the footer which layers are
  selected and the effect's current values (including Creative, Vignette,
  extras and the composition's Grad Exposure state).

The `jsx/main.jsx` script is loaded automatically: through the manifest's
`ScriptPath` or, as a fallback, by the panel itself via `$.evalFile`.

## What the effect applies

Everything goes through `ADBE Lumetri`, on an effect renamed to **"Auto Anime
Correction"**. Saturation is relative (0 = neutral; the value sent to Lumetri
is `100 + x`).

| Parameter    | Real property         | Soft  | Medium | Strong |
|--------------|-----------------------|-------|--------|--------|
| Temperature  | `ADBE Lumetri-0007`   | +6    | +10    | +16    |
| Tint         | `ADBE Lumetri-0008`   | -3    | -5     | -8     |
| Exposure     | `ADBE Lumetri-0011`   | 0     | 0      | +0.25  |
| Contrast     | `ADBE Lumetri-0012`   | +3    | +5     | +8     |
| Saturation   | `ADBE Lumetri-0020`   | +8    | +15    | +25    |
| Highlights   | `ADBE Lumetri-0013`   | +4    | +8     | +12    |
| Shadows      | `ADBE Lumetri-0014`   | -5    | -10    | -15    |
| Whites       | `ADBE Lumetri-0015`   | +3    | +5     | +8     |
| Blacks       | `ADBE Lumetri-0016`   | -3    | -5     | -8     |

Real ranges in AE 2026 (for reference when creating new presets):

| Property             | Range          | Neutral |
|----------------------|----------------|---------|
| Temperature / Tint   | -300 to +300   | 0       |
| Exposure             | -7 to +7       | 0       |
| Contrast             | -150 to +150   | 0       |
| Highlights / Shadows / Whites / Blacks | -150 to +150 | 0 |
| Saturation           | 0 to 300       | 100     |

Note: Temperature/Tint values were calibrated to the script's -300..300 range.
The Strong preset's exposure was reduced to +0.25 (+2 stops blew out the
image).

### Preset library (Presets tab)

All of them use the same 9 Lumetri properties (relative saturation: 0 =
neutral). Column order: Temp, Tint, Exp, Contrast, Saturation, Highlights,
Shadows, Whites, Blacks.

| Preset          | id           | Category  | Temp | Tint | Exp   | Cont | Sat | HL  | Sh  | Wh | Bk  |
|-----------------|--------------|-----------|------|------|-------|------|-----|-----|-----|----|-----|
| Golden Hour     | `golden`     | Warm      | +55  | +4   | +0.35 | +12  | +22 | +6  | +10 | +8 | -4  |
| Sunset          | `sunset`     | Warm      | +85  | +10  | +0.15 | +25  | +38 | +12 | +18 | +10 | -10 |
| Retro           | `retro`      | Warm      | +48  | +8   | 0     | +10  | -32 | +6  | +14 | +6 | +12 |
| Moonlit Night   | `night`      | Cool      | -65  | +6   | -0.55 | +8   | -18 | -10 | -20 | -6 | -12 |
| Winter          | `winter`     | Cool      | -40  | -6   | +0.05 | +6   | -8  | +4  | +6  | +4 | -4  |
| Moody           | `moody`      | Cool      | -30  | +4   | -0.35 | +16  | -30 | -15 | -25 | -10 | -8 |
| Teal & Orange   | `tealorange` | Cinema    | +22  | -2   | +0.05 | +26  | +14 | +10 | +4  | +8 | -8  |
| Cinematic       | `cinema`     | Cinema    | -18  | +2   | -0.10 | +32  | -22 | -8  | -10 | +6 | -14 |
| Macabre         | `macabre`    | Cinema    | -25  | -28  | -0.30 | +24  | -20 | -8  | -18 | -6 | -12 |
| Classic Anime   | `classic`    | Stylized  | +18  | +6   | +0.20 | +30  | +35 | +10 | +8  | +10 | -12 |
| Pastel          | `pastel`     | Stylized  | +12  | +8   | +0.45 | -18  | -6  | -12 | +30 | -6 | +22 |
| Dreamy          | `dreamy`     | Stylized  | +10  | +12  | +0.55 | -10  | +12 | +22 | +25 | +12 | +14 |
| Vivid Pop       | `vivid`      | Stylized  | +8   | 0    | +0.10 | +20  | +55 | +6  | -8  | +8 | -8  |
| Neon            | `neon`       | Stylized  | -20  | +22  | +0.10 | +28  | +48 | +12 | +8  | +10 | -10 |

The values are duplicated in `jsx/main.jsx` (`AEC_PRESETS`) and in
`index.html` (`PRESETS`/`LIBRARY_LIST`): when creating or changing a preset,
keep both sides the same (ids and values must match).

### My presets (your own presets)

Save a complete preset your way in the **Adjustments** tab:

1. Adjust the sliders (if you want, click a look first to load its values and
   extra effects, and/or build grads in the **Grad** tab).
2. Type a name in the **"Save current adjustments as a preset…"** field and
   click **Save preset** (or press Enter).

What is saved:

- the **9 slider values** (Temperature, Tint, Exposure, Contrast, Saturation,
  Highlights, Shadows, Whites and Blacks);
- the **active look/preset extras** — Creative, Vignette, `AAC Glow` and
  `AAC Grain` (the same ones that **Apply manual adjustments** keeps until you
  switch looks/presets or reset);
- the **grads** (`AAC Grad Exposure`) applied to the active composition at save
  time (read from AE via `aecGetGrad()`).

With no extras and no grads, the preset stores only basic correction. The
saved preset appears under **My presets** at the top of the **Presets** tab,
with a thumbnail (hover to see before), **☆** to favorite, **pencil** to
rename, **duplicate** and **×** to delete. Click the card to apply: the
sliders and thumbnail update in the panel, and AE receives
`aecApplyUserPreset` (the 9 adjustments, the extras — recreating
`AAC Glow`/`AAC Grain` and zeroing whatever the preset does not use — and, if
there are grads, the saved stack replaces the current one). The applied card
is highlighted in blue, like the others.

- **Saving with an existing name** (case-insensitive) overwrites the preset,
  keeping its position in the list.
- **Rename**: click the pencil on the card; the name becomes an editable field
  (Enter or leaving the field confirms, Esc cancels). The new name follows the
  same rules: up to 28 characters and no duplicate of another preset (equal
  names are rejected with a footer warning).
- **Duplicate**: creates a copy right below the original, with the same
  params, extras and grads. The name is "Name (copy)"; if it already exists,
  "Name (2)", "Name (3)"… Respects the limit of 24 presets.
- **Favorites and recents**: **☆** becomes **★** and stores the preset in
  favorites (`localStorage`, key `aecFavs_v1`); applying a preset stores its id
  in recents (`aecRecents_v1`, up to 6), which become **Recent** chips at the
  top of the panel.
- **Limits**: up to 24 saved presets and names up to 28 characters (spaces at
  the ends are trimmed; long names are cut). They are stored in the panel
  (`localStorage`, key `aecUserPresets_v1`).
- **Export/Import**: the **Export presets & grads** and **Import** buttons (in
  the My presets section and at the end of the Grad tab) open the system
  save/open dialog (via CEP's `window.cep.fs`; in a browser they fall back to
  file download/input) and use JSON like this:

```json
{
  "version": "2.9.3",
  "app": "ColorAutoCorrection",
  "presets": [
    {
      "name": "My preset",
      "params": { "temperature": 22, "tint": -6, "exposure": 0.35, "contrast": 18, "saturation": 24, "highlights": 9, "shadows": -11, "whites": 7, "blacks": -9 },
      "fx": null
    }
  ],
  "gradPresets": [
    { "name": "My light", "spec": "0.8,315,70,45,25,1" }
  ]
}
```

  On import, the panel accepts `presets` (or a simple list) and `gradPresets`;
  each preset has its values sanitized (`params` within slider limits, `fx`
  within Creative/Vignette/Glow/Grain/grads), the name is cut to 28 characters
  (grad: 24), and presets with the same name (case-insensitive) are
  **updated** keeping their id; new ones are appended while respecting limits
  (24 presets, 12 grad presets). Invalid or over-limit items are skipped, and
  the footer reports how many were imported/updated/skipped, e.g.:
  `OK: imported 2 new preset(s), 1 updated; grads: 1 new.`
- **Reset to default** / **Remove effect** clear the active extras: after
  them, a saved preset stores only the sliders (and any grads still in AE).
  **Apply manual adjustments** does not clear extras — the saved preset keeps
  storing the active look's extras.
- API spec (6 sections separated by `|`):
  `params(9) | creative(5) | vignette(4) | glow(3) | noise | grad`, with `-`
  for absent blocks. `grad` is `stops,angle,position,width,temp[,shape];...` —
  `shape` (6th field, `1` = radial/elliptical) only appears when the grad is
  radial; linear grads keep 5 fields. E.g.:
  `22,-6,0.35,18,24,9,-11,7,-9|-|-|-|0|0.8,35,30,55,30` (only the 9 adjustments
  + 1 linear grad, no extras).

### Looks (Looks tab)

Inspired by Magic Bullet Looks, each look is a "stack" of effects applied to
the same layer:

- **Color** — the 9 basic Lumetri properties (table above).
- **Creative** — Lumetri's creative block: *Faded Film*, *Sharpen*, *Vibrance*,
  *Saturation* (creative) and *Tint Balance*.
- **Vignette** — native Lumetri vignette: *Amount*, *Midpoint*, *Feather* and
  *Roundness*.
- **AAC Glow** — native **Glow** effect (`ADBE Glo2`), renamed to `AAC Glow`:
  *Glow Threshold*, *Glow Radius* and *Glow Intensity* (bloom, halation,
  pro-mist).
- **AAC Grain** — native **Noise** effect (`ADBE Noise`), renamed to
  `AAC Grain`: *Amount of Noise* (film grain).

The extras use the `AAC ` prefix specifically so the script can find and
remove them safely (when switching looks, resetting or removing) without
touching effects you added yourself. The Looks tab thumbnails are computed on
demand (when the tab opens) and simulate color, vignette, glow and grain on
canvas.

Extra properties used (checked in AE 2026 / 26.3):

| Effect | Parameter | Real property | Range |
|--------|-----------|---------------|-------|
| Lumetri (Creative) | Faded Film | `ADBE Lumetri-0028` | 0 to 150 |
| Lumetri (Creative) | Sharpen | `ADBE Lumetri-0029` | -100 to +100 |
| Lumetri (Creative) | Vibrance | `ADBE Lumetri-0030` | -100 to +100 |
| Lumetri (Creative) | Saturation (creative) | `ADBE Lumetri-0031` | 0 to 300 (neutral 100) |
| Lumetri (Creative) | Tint Balance | `ADBE Lumetri-0033` | -150 to +150 |
| Lumetri (Vignette) | Amount | `ADBE Lumetri-0051` | -5 to +5 |
| Lumetri (Vignette) | Midpoint | `ADBE Lumetri-0052` | 0 to 100 (neutral 50) |
| Lumetri (Vignette) | Roundness | `ADBE Lumetri-0053` | -100 to +100 |
| Lumetri (Vignette) | Feather | `ADBE Lumetri-0054` | 0 to 100 (neutral 50) |
| AAC Glow (`ADBE Glo2`) | Glow Threshold / Radius / Intensity | `ADBE Glo2-0002/-0003/-0004` | 0–255 / 0–1000 / 0–255 |
| AAC Grain (`ADBE Noise`) | Amount of Noise | `ADBE Noise-0001` | 0 to 100 |

Table columns: Temp, Tint, Exp, Cont, Sat, HL, Sh, Wh, Bk (basic color) ·
Creat. (Faded/Vibrance/TintBalance/Sharpen) · Vignette (Amount/Midpoint/Feather) ·
Glow (Threshold/Radius/Intensity) · Grain (Amount).

The first 6 in the table are the **Anime** looks (category **Anime**, v2.9);
the others keep the Cinema, Film, Lens and Creative categories.

| Look            | id           | Category | Temp | Tint | Exp   | Cont | Sat  | HL  | Sh  | Wh | Bk  | Creat. (Fade/Vib/TB/Sharp) | Vignette (Amt/Mid/Feather) | Glow (Thr/Rad/Int) | Grain |
|-----------------|--------------|----------|------|------|-------|------|------|-----|-----|----|-----|----------------------------|---------------------------|--------------------|------|
| Shinkai Skies   | `shinkai`    | Anime    | -12  | +4   | +0.22 | +16  | +22  | +10 | +16 | +6 | +6  | 6 / 32 / 2 / 8             | -0.6 / 52 / 70            | 170 / 40 / 0.7     | —    |
| Sunset Anime    | `animesunset`| Anime    | +42  | +12  | +0.12 | +18  | +30  | +14 | +14 | +8 | -4  | 12 / 26 / 5 / 0            | -1.0 / 48 / 62            | 160 / 55 / 0.95    | —    |
| Neon Night      | `neonnight`  | Anime    | -28  | +18  | -0.05 | +22  | +34  | +10 | +12 | +6 | -8  | 8 / 30 / 9 / 0             | -1.6 / 44 / 58            | 140 / 70 / 1.2     | —    |
| Pastel Candy    | `pastelcandy`| Anime    | +8   | +10  | +0.35 | -16  | -4   | -10 | +26 | -6 | +20 | 26 / 8 / 4 / 0             | -0.4 / 55 / 72            | 175 / 46 / 0.8     | —    |
| Ghibli-like     | `ghibli`     | Anime    | +14  | -8   | +0.14 | +10  | +18  | +4  | +12 | +2 | +8  | 10 / 22 / -3 / 0           | -0.7 / 50 / 66            | 185 / 32 / 0.5     | 2    |
| Cel Shine       | `cel`        | Anime    | +6   | +2   | +0.16 | +24  | +30  | +12 | +8  | +8 | -10 | 3 / 20 / 0 / 14            | -0.8 / 50 / 64            | 182 / 26 / 0.65    | —    |
| Blockbuster     | `blockbuster`| Cinema   | +18  | -4   | +0.05 | +22  | +8   | +8  | +4  | +8 | -10 | 8 / 25 / 0 / 0             | -1.6 / 45 / 65            | 190 / 28 / 0.55    | —    |
| Day for Night   | `dayfornight`| Cinema   | -40  | +6   | -0.55 | +14  | -22  | -14 | -18 | -8 | -8  | 12 / -10 / 0 / 0           | -2.2 / 46 / 60            | 170 / 40 / 0.5     | —    |
| Bleach Bypass   | `bleach`     | Cinema   | -6   | 0    | +0.10 | +38  | -38  | +6  | -6  | +10| -6  | 6 / -20 / 0 / 18           | -1.4 / 48 / 55            | —                  | 4    |
| Noir            | `noir`       | Cinema   | 0    | 0    | +0.05 | +36  | -100 | +8  | -8  | +10| -12 | 5 / 0 / 0 / 14             | -2.6 / 42 / 70            | 200 / 20 / 0.3     | 6    |
| Hero Shot       | `hero`       | Cinema   | +32  | +2   | +0.15 | +18  | +10  | +12 | +12 | +8 | -6  | 4 / 18 / 4 / 0             | -1.8 / 46 / 62            | 175 / 46 / 0.8     | —    |
| Kodak 400       | `kodak`      | Film     | +26  | +4   | +0.12 | +10  | +14  | -6  | +14 | -4 | +8  | 28 / 12 / 3 / 0            | -1.0 / 50 / 60            | —                  | 7    |
| Fuji Soft       | `fuji`       | Film     | -18  | +2   | +0.20 | -8   | -6   | -10 | +20 | -6 | +14 | 30 / 10 / 0 / 0            | -0.8 / 52 / 65            | —                  | 5    |
| CineStill 800T  | `cinestill`  | Film     | -45  | +8   | -0.10 | +12  | +6   | 0   | +8  | 0  | -6  | 14 / 15 / 0 / 0            | -1.5 / 48 / 60            | 150 / 60 / 1.25    | 8    |
| Polaroid        | `polaroid`   | Film     | +22  | +10  | +0.25 | -12  | -12  | -8  | +26 | -8 | +26 | 45 / 6 / 0 / 0             | -1.2 / 55 / 65            | —                  | 4    |
| Lomo            | `lomo`       | Film     | -8   | -6   | +0.05 | +34  | +38  | +6  | -10 | +8 | -14 | 6 / 30 / -6 / 0            | -3.2 / 40 / 55            | —                  | 3    |
| Pro-Mist        | `promist`    | Lens     | +8   | +2   | +0.18 | -6   | +2   | +14 | +18 | +6 | +10 | 16 / 10 / 0 / -10          | -0.6 / 52 / 70            | 140 / 70 / 0.95    | —    |
| Halation        | `halation`   | Lens     | +12  | +4   | +0.12 | +10  | +8   | +10 | +6  | +8 | -4  | 8 / 14 / 3 / 0             | -1.2 / 48 / 62            | 165 / 55 / 1.1     | 3    |
| Neon Dream      | `neonlens`   | Lens     | -16  | +14  | +0.12 | +18  | +28  | +10 | +10 | +8 | -8  | 10 / 30 / 8 / 0            | -1.6 / 46 / 60            | 150 / 80 / 1.35    | —    |
| VHS 90s         | `vhs`        | Creative | +10  | -4   | +0.10 | -10  | +12  | -8  | +16 | -6 | +18 | 35 / 12 / 0 / -20          | -1.0 / 50 / 60            | 150 / 35 / 0.7     | 12   |
| Aged Sepia      | `sepia`      | Creative | +48  | +6   | +0.05 | +8   | -80  | -6  | +18 | -6 | +16 | 34 / 0 / 0 / 0             | -2.4 / 44 / 75            | —                  | 9    |
| Anime Film      | `animefilm`  | Creative | +10  | +2   | +0.08 | +14  | +12  | 0   | +10 | 0  | +4  | 18 / 18 / 2 / 0            | -1.0 / 50 / 60            | 180 / 30 / 0.6     | 3    |

Roundness is 0 in all looks. The extras (Creative/Vignette/Glow/Grain) and the
looks' `grad` are also duplicated in `jsx/main.jsx` (`AEC_PRESETS`) and in
`index.html` (`LOOK_FX`): keep both sides the same.

### Grad Exposure (Grad tab)

Inspired by Magic Bullet Looks' *Grad*, it is a gradient exposure that covers
the entire composition (not just the selected layer). Each grad becomes its
own adjustment layer — **`AAC Grad Exposure`**, **`AAC Grad Exposure 2`**, …
up to 4, stacked right above the highest selected layer (grad 1 is at the top
of the stack). Each layer contains:

- a **Lumetri** effect renamed to `AAC Grad Exposure`, with **Exposure**
  (`ADBE Lumetri-0011`, from -3 to +3 stops) and **Temperature**
  (`ADBE Lumetri-0007`, from -100 to +100; positive warms, negative cools);
- a **mask** with *Mask Feather*: in the **linear** grad (default) it is a
  half-plane rectangle perpendicular to the direction (exposure is 0 on one
  side and goes up to the chosen value on the other, with a soft transition
  defined by the width); in the **radial/elliptical** grad it is an **ellipse**
  (major axis along the angle, minor axis 0.72×; center at `position + angle`)
  with the equivalent feather — it becomes a circular light or shadow spot
  that dissolves with the transition. The layer comment stores the parameters,
  including `shape=0`/`shape=1`.

Tab controls:

- **Interactive frame**: shows the illustrative scene with **all grads in the
  stack applied**; the selected grad appears with a solid center line, the
  handle, dashed transition lines and the arrow. Other grads appear with
  subtle dashed lines. Drag on the frame to aim the selected grad: the
  direction goes from the center to the pointer (the side that becomes
  brighter or darker), and the center line passes through the pointer. In
  **radial** mode the frame draws the ellipse (outline and guides), and
  dragging moves the center (position + angle). The corner label shows stops,
  temperature and position in the stack (e.g. `1/2`).
- **Grad stack**: each item shows its number and a summary (`+1.0 · 90°`);
  click the item to edit it, **×** to remove it and **+ Grad** to add another
  (up to 4). The frame and sliders always edit the selected grad (highlighted
  in blue).
- **Sliders**:

| Control    | Slider id | Range        | Default | Meaning |
|------------|-----------|--------------|---------|---------|
| Exposure   | `stops`   | -3.0 to +3.0 | +1.0    | exposure stops (positive brightens, negative darkens) |
| Angle      | `angle`   | 0° to 359°   | 90°     | direction in which exposure increases: 0=right, 90=top, 180=left, 270=bottom |
| Position   | `pos`     | 0% to 100%   | 50%     | transition center (linear) or spot center (radial) along the direction (50% = center of frame) |
| Transition | `width`   | 5% to 100%   | 35%     | transition width (light/shadow diameter in radial), as % of the composition diagonal |
| Temperature| `temp`    | -100 to +100 | 0       | grad tint: positive makes it warmer (orange), negative cooler (blue) |

- **Shape (Linear / Radial)**: the selected grad can be **linear** (default:
  half-plane; exposure is 0 on one side and goes up to the chosen value on the
  other) or **radial/elliptical** (a circular light or shadow — ellipse with
  major axis along the angle and minor axis at 0.72× — centered at
  `position + angle`, dissolving with the transition). The shape is stored in
  each grad in the stack.
- **Invert direction**: in linear it rotates 180° (swaps the side that
  brightens/darkens); in radial it inverts exposure (light ↔ shadow).
- **Apply grad exposure**: sends the whole stack to AE
  (`aecApplyGradStack(spec)`). Existing grad layers are reused/renamed and
  missing ones are created; leftovers are removed. The stack is repositioned
  above the highest selected layer that is not a grad; if only grads are
  selected, it is updated in place. The original selection is preserved.
- **Remove grads**: removes all grad layers from the active composition
  (`aecRemoveGrad()`).
- **Shortcuts**: set the selected grad and apply the stack right away:

| Shortcut    | Effect                                   | stops | angle | position | transition | temp |
|-------------|------------------------------------------|-------|-------|----------|------------|------|
| ND Top      | darkens the top (ND grad)                | -1.2  | 90°   | 58%      | 38%        | 0    |
| ND Bottom   | darkens the bottom                       | -1.0  | 270°  | 58%      | 38%        | 0    |
| Window Light| soft warm light coming from the left     | +1.1  | 180°  | 35%      | 50%        | +30  |
| Side Flare  | warm flare coming from the right         | +1.4  | 0°    | 22%      | 55%        | +40  |
| Rim Light   | warm light coming down from the top      | +1.2  | 90°   | 40%      | 45%        | +25  |
| Cold Night  | dark, cool top                           | -1.2  | 90°   | 62%      | 45%        | -35  |

- **Grad presets**: ready-made stacks that replace the editor stack and are
  applied right away. Built-in: **ND Top**, **Window Light**, **Side Flare**,
  **Double Cinema** (ND on top + warm light in the bottom-right corner),
  **Golden Hour** (golden light in the top-right corner + cool shadow in the
  bottom-left) and **Blue Night** (dark, cool top + slightly bluish bottom).
- **Custom presets**: type a name and click **Save** (or press Enter) to store
  the current stack; it appears in the same list with an **×** to delete.
  Saving with an existing name overwrites it. They are stored in the panel
  (`localStorage`, key `aecGradPresets_v1`, up to 12).

Stack spec (used by the API and by looks):

```
stops,angle,position,width,temp,shape;stops,angle,position,width,temp,shape;...
```

E.g.: `-1.1,90,58,40,0;0.8,315,70,45,25,1` (2 grads: linear ND on top + warm
radial light in the corner). `temp` (5th field) and `shape` (6th field) are
optional for compatibility: `shape` `0` = linear (default) and `1` =
radial/elliptical; the panel and `aecGetGrad()` only write `,1` for radial
grads (linear ones keep 5 fields, and items with 4 fields count as `temp = 0`).
The maximum is 4 grads; extra items are ignored.

Looks with an embedded grad (the look's grad is applied in place of the current
stack; looks without a grad do not change grads):

| Look          | id            | Grad (stops/angle/position/transition/temp[,shape]) |
|---------------|---------------|-----------------------------------------------------|
| Shinkai Skies | `shinkai`     | 1 grad: `0.7,45,35,55,20` |
| Sunset Anime  | `animesunset` | 1 grad: `0.9,270,28,50,35` |
| Neon Night    | `neonnight`   | 1 grad: `-0.7,90,60,45,-25` |
| Blockbuster   | `blockbuster` | 2 grads: `-1,90,58,40,0` + `0.9,35,30,55,30` |
| Day for Night | `dayfornight` | 1 grad: `-0.9,90,62,45,-35` |
| Hero Shot     | `hero`        | 1 grad: `0.9,90,38,50,25` |
| Lomo          | `lomo`        | 1 grad: `-1.1,90,58,38,0` |
| Neon Dream    | `neonlens`    | 1 grad: `1.2,0,22,55,35` |

Behavior and integration:

- When opening the Grad tab (and when focus returns to the panel), the stack
  is read from AE (`aecGetGrad()`): if the active composition already has
  grads, the stack, sliders and frame show the applied values; if it does not,
  the editor stays as it is so you can apply it again.
- Grads are separate layers: applying presets, looks or manual adjustments to
  layers does not change grads (except looks with an embedded grad), and
  changing grads does not change layer adjustments. **Reset to default** and
  **Remove effect** remove all grad layers.
- Preview capture (`aecGrabPreviewStart`/`aecGrabPreviewEnd`) is performed on
  the original composition with the extension's effects (Lumetri/extras and
  grad layers) disabled only during capture and at reduced resolution in
  `fast` mode; the original layers — including grad layers — are restored
  afterwards and the temporary PNG is deleted.
- Diagnostics (`aecDebug`) shows one line per grad (with layer, exposure,
  temp, feather and the parameters saved in the layer comment) or
  `Grad exposure: N layer(s)` when there is more than one.
- Out-of-range values are clamped/rounded: stops in -3..+3, angle normalized
  to 0..359, position in 0..100, transition in 5..100 and temperature in
  -100..+100.
- Compatibility: `aecApplyGradExposure(stops, angle, position, width, temp,
  shape)` still works (`temp` and `shape` are optional; `shape` 0 = linear,
  1 = radial/elliptical) and applies **one** grad, replacing the previous
  stack; the return is the same as before
  (`OK: grad exposure +S stop(s), angle A degrees, position P%, transition W%.`,
  plus ` (radial)` after `W%` when `shape` = 1 and `, tint +T`/`, tint -T`
  when `temp` ≠ 0).

## ExtendScript API (`jsx/main.jsx`)

```js
aecApplyAnime("soft" | "medium" | "strong")   // also accepts "suave"/"medio"/"forte"
aecApplyAnime("golden" | "sunset" | "retro" | "night" | "winter" | "moody"
            | "tealorange" | "cinema" | "macabre" | "classic" | "pastel"
            | "dreamy" | "vivid" | "neon")    // preset library
aecApplyAnime("shinkai" | "animesunset" | "neonnight" | "pastelcandy"
            | "ghibli" | "cel"                // Anime looks (v2.9)
            | "blockbuster" | "dayfornight" | "bleach" | "noir" | "hero"
            | "kodak" | "fuji" | "cinestill" | "polaroid" | "lomo"
            | "promist" | "halation" | "neonlens" | "vhs" | "sepia"
            | "animefilm")                    // looks (color + AAC extras)
            // with intensity < 100% the message adds " (intensity N%)"
aecListPresets()    // "id|label" list (one per line) of the 39 available presets
aecSetIntensity(pct) // 0..100: strength of aecApplyAnime, aecApplyUserPreset, aecApplyState
                    // and aecApplyManual (default 100; out of range is clamped to 0..100)
aecGetIntensity()   // current percentage (0..100)
aecUndo()           // undoes the last application (up to 12 levels): selected layers,
                    // extras, grads, stack position and selection; returns
                    // "OK: undone (<label>)." or "Nothing to undo."
aecReadSelected()   // reads the 1st selected layer (ignores grad layers):
                    // "OK|<6-section spec>|<had effect 0/1>|<layer name>"
                    // (or "ERROR: ..."); the spec is the same as aecApplyUserPreset
aecApplyManual(temp, tint, exp, con, sat, hi, sh, wh, bk)  // relative saturation;
                    // the 9 values are multiplied by the current intensity (aecSetIntensity)
aecApplyManual('{"saturation":15,"contrast":5}')           // simple object
aecApplyGradExposure(stops, angle, position, width, temp, shape) // 1 grad (replaces the stack)
                    // stops -3..+3 | angle 0..359 (0=right, 90=top) | position 0..100
                    // width 5..100 (% of diagonal) | temp -100..+100 (optional, + = warm)
                    // shape (optional): 0 = linear (default), 1 = radial/elliptical
                    // Creates/reuses the "AAC Grad Exposure" adjustment layer above the
                    // highest selected layer. Returns "OK: grad exposure ..." or "ERROR: ...".
aecApplyGradStack(spec) // stack of up to 4 grads: "stops,angle,position,width,temp[,shape];..."
                    // (temp and shape optional in each item; items beyond 4 are ignored).
                    // "AAC Grad Exposure", "AAC Grad Exposure 2", ... layers in stack
                    // order (grad 1 on top). Returns "OK: ..." or "ERROR: ...".
aecRemoveGrad()      // removes all "AAC Grad Exposure*" layers from the active comp
                    // (also goes on the aecUndo stack)
aecGetGrad()         // active comp stack: "stops,angle,position,width,temp[,1];..." or "none"
                    // (the ",1" only appears on radial grads)
aecApplyUserPreset(name, spec) // preset saved in "My presets" (spec: 6 sections "|")
                    // params(9) | creative(5) | vignette(4) | glow(3) | noise | grad
                    // params: temperature,tint,exposure,contrast,saturation,highlights,shadows,whites,blacks
                    // creative: fade,sharpen,vibrance,saturation,tintBalance
                    // vignette: amount,midpoint,roundness,feather | glow: threshold,radius,intensity
                    // "-" = absent block | noise: 0..100 (0 = no grain)
                    // grad: "stops,angle,pos,width,temp[,shape];..." (shape 1 = radial)
                    // E.g.: "22,-6,0.35,18,24,9,-11,7,-9|-|-|-|0|0.8,35,30,55,30"
                    // Returns "OK: preset <name> applied to N layer(s)." (+ " (intensity N%)"
                    // and " Grad: N grad(s) applied.") or "ERROR: invalid parameters." (without changing anything)
aecApplyState(label, spec, flags) // applies the full panel state (6-section spec, same as
                    // aecApplyUserPreset), scaled by the current intensity (aecSetIntensity):
                    // params + Creative + Vignette + Glow/Grain + grads. This is what the panel uses in
                    // Apply manual adjustments, Vary, Surprise me and live intensity.
                    // flags (optional, bitmask): 1 = do not push undo; 2 = "live" (only applies
                    // if the selection is the same as the last application; otherwise returns "SKIP: ...")
                    // "-" in creative/vignette/glow/noise = do not touch the layer's AAC extras;
                    // "-" in grad = do not touch the comp's grads; at 0% intensity grads drop out and
                    // glow/grain are removed. Returns "OK: <label> applied to N layer(s)"
                    // (+ " (intensity K%)" and " Grad: N grad(s) applied.") or "ERROR: ..."
aecResetDefaults()  // zeroes adjustments (basic + Creative + Vignette), removes AAC extras and grads
aecReset()          // removes the effect and AAC extras from selected layers and grads from the comp
                    // (apply, reset and remove go on the aecUndo stack)
aecDebug()          // diagnostic text (basic, creative, vignette, extras and grad)
aecGrabPreviewStart(mode) // starts asynchronous capture on the active comp (mode "fast" = reduced
                    // resolution ~1000px; "full" = full resolution): turns off only the
                    // extension's effects on the comp (Lumetri, AAC Glow, AAC Grain and AAC Grad
                    // Exposure layers), writes the current frame PNG to %TEMP% and returns "OK|<path>"
                    // or "ERROR: ..." (error with no active comp or if AE is rendering).
                    // Combine with PNG polling and aecGrabPreviewEnd(); a new Start
                    // restores the previous pending capture before starting.
aecGrabPreviewEnd() // restores effects/resolution from the pending capture and deletes the PNG; returns "OK"
aecGrabPreviewRestore() // restores the pending comp without deleting the PNG (safety); returns "OK"
aecGrabPreview()    // legacy synchronous shortcut: Start("fast") + wait for PNG + End, keeping the
                    // PNG for the caller to read; returns "OK|<path>" or "ERROR: ..."
aecPreviewSignature() // active comp signature "id|time|number of layers", "none" (no
                      // active comp) or "rendering" (AE rendering/pre-rendering; the
                      // panel captures nothing in that state)
```

> **Intensity** (`aecSetIntensity`) applies to `aecApplyAnime` (presets and
> looks), `aecApplyUserPreset`, `aecApplyState` and `aecApplyManual`: with
> k = pct/100, the 9 sliders, Creative, Vignette (with midpoint/feather going
> from neutral 50 to the value), Glow (intensity), Grain and look grads (stops
> and temp) are multiplied by k; glow threshold/radius and grad geometry stay
> the same, and glow (or grad) is omitted if it becomes too weak (intensity <
> 0.01 or stops/temp near zero); with k = 0 grads drop out. Grads applied
> manually (`aecApplyGradStack`, `aecApplyGradExposure`) are not scaled.
>
> **Undo** (`aecUndo`) applies to applying a preset/look/user preset, manual
> adjustments, grads (`aecApplyGradStack`, `aecApplyGradExposure`,
> `aecRemoveGrad`), reset to default and remove effect. Each snapshot stores
> the layers selected at the time (parameters, Creative, Vignette, `AAC Glow`,
> `AAC Grain` and whether the effect existed), the composition's grads (with
> position and shape) and the selection; the stack has up to 12 levels and
> lives in the ExtendScript engine (restarting AE/panel clears the stack).
>
> The **Apply manual adjustments** button, **Vary** and **Surprise me** send
> the full panel state via `aecApplyState` (sliders + extras + grads of the
> current state, scaled by intensity). Direct calls to `aecApplyManual` keep
> changing only the 9 basic Lumetri parameters (multiplied by the current
> intensity), without touching extras or grads; if a look is applied, the
> extras (Creative, Vignette, Glow/Grain) remain until you apply another
> preset or click **Reset to default**. Grad exposure lives in separate
> adjustment layer(s) and is not affected by presets, looks or manual
> adjustments (except looks with an embedded grad, which replace the grad
> stack).

## Validation (v2.9.3 — English interface)

The English version keeps every feature and was verified with three automated
suites:

- **Panel UI** (headless Chromium with a CEP mock API): **288 checks passed,
  0 failed, 0 console errors** — English title, tabs (Adjustments, Presets,
  Looks, Grad), 3 quick presets, 14 library presets, 22 looks, tutorial,
  sliders, search/category filters, favorites, recent chips, My presets
  (save, rename, duplicate, delete, export/import), Apply manual adjustments,
  Vary, Surprise me, intensity (live update and SKIP guard), Read layer,
  Undo, Reset to default, Remove effect, Diagnostics, Grad Exposure tab
  (shape, invert, stack up to 4, shortcuts, saved grad presets), comparator,
  preview capture (async + legacy fallback) and the updater button; text,
  titles, placeholders and status messages scanned for leftover Portuguese
  words/accented letters (none found; only typographic symbols such as
  `— · ★ × °`).
- **Updater** (`update.js` run under Node): **53 checks passed** —
  `validateFeed` error messages, `friendlyError` mappings (no Node, network,
  404), version comparison, allowed file list (including `README.md`), version
  consistency 2.9.3 across `index.html`, `jsx/main.jsx`, `update.js` and
  `CSXS/manifest.xml`, English status strings and no legacy `ERRO:` prefix.
- **After Effects 2026** (`AfterFX.exe -noui` with the real `jsx/main.jsx`):
  **138 checks passed** — `aecVersion()` = 2.9.3, English error messages with
  no active composition / no selection, presets and looks (including legacy
  aliases `suave`/`medio`/`forte`), intensity (50% scaling and live apply),
  manual adjustments (numbers, JSON string and object), My presets, Grad
  Exposure (single, stack, radial, classic API, remove), look with embedded
  grad, reset to default, remove effect, undo, diagnostics text and preview
  capture (two-step and legacy).

## Troubleshooting

- **"activate a composition in the timeline"**: click the timeline/composition
  tab before applying.
- **"select at least one layer"**: select the video layers in the timeline.
- **"layer does not accept effects (camera/light?)"**: cameras, lights and
  nulls do not accept effects.
- The panel did not open: confirm `PlayerDebugMode=1` (step 1), restart AE and
  check that the folder is at
  `...\CEP\extensions\ColorCorrectionPanel\CSXS\manifest.xml`.
- The **Update extension** button says the update is unavailable: close and
  reopen After Effects (CEP's Node is only loaded after restarting with the
  new `manifest.xml`). If it says it could not check, check your internet
  connection; if it says the update has not been published yet, wait for it to
  be published in the repository.
- Alternative without the panel: run `jsx/main.jsx` via **File → Scripts →
  Run Script File...** and call the functions from the console/script.

## Uninstall

Just delete the `ColorCorrectionPanel` folder from the `extensions` folder and
restart After Effects.
