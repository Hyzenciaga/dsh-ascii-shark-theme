<h1 align="center">ASCII Shark</h1>
<p align="center">A living ASCII ocean for DeepSeek Harness.</p>
<p align="center">
  <a href="README.md"><img alt="简体中文" src="https://img.shields.io/badge/简体中文-394B58?style=for-the-badge"></a>
  <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-267B86?style=for-the-badge"></a>
</p>
<p align="center">
  <a href="https://github.com/Hyzenciaga/dsh-ascii-shark-theme/archive/refs/heads/main.zip">Download ZIP</a> · <a href="LICENSE">MIT</a> · <a href="https://github.com/Hyzenciaga/dsh-ascii-shark-theme/issues">Report an issue</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/lagoon.png">
  <img src="docs/mist.png" alt="An ASCII shark, orca and hammerhead swimming among schools of fish" width="100%">
</picture>

<p align="center"><sub>Engine frames · <a href="docs/mist.png">Sea mist / light</a> · <a href="docs/lagoon.png">Lagoon / dark</a></sub></p>

The sharks can stay after your first message. Watch schools scatter and regroup as they evade a chase. For quieter reading, slow the scene down, freeze it or keep the ocean on the new chat screen.

This independent community plugin draws the scene live on Canvas. It needs no external videos, fonts or images.

## Install

1. [Download the ZIP](https://github.com/Hyzenciaga/dsh-ascii-shark-theme/archive/refs/heads/main.zip) and extract it to a permanent location.
2. In DSH, go to **Plugins → Add plugin** and select the local folder containing `package.json`, `cordis.patch.yml` and `lib/client.js`. The client comes prebuilt; you don't need npm.
3. Enable the plugin and open **ASCII Shark** in the sidebar. Check **More** if the list is collapsed.

New installs show the sidebar shortcut only. Upgrades keep saved choices. To show the shortcut in the sidebar, in Settings or in both, open **Plugins → ASCII Shark → Settings**. DSH may link to the local folder, so don't move or delete it while the plugin is enabled.

## Customize the ocean

The live preview uses the same engine as the background. Start with a palette and species, then adjust the motion.

| Goal | Try this |
| --- | --- |
| Read with less movement | Use the conversation area, Sea mist and a lower speed or opacity. Limit the ocean to new chats to hide it once you start talking. |
| See fish behind the sidebar | Choose the whole window. Sidebars, message bubbles and the input card have separate backgrounds. |
| Mix species | Select several of the nine cards and set the count to 1–5. Species repeat in selection order, or you can randomize within your selection. |
| Hide small fish | Set school density to zero. Adjust shark size and trails separately. |
| Take a screenshot | Freeze the scene. Turning off the skin keeps your preferences; reset the appearance to start over. |

Sea mist, Lagoon, Indigo and Amber follow DSH's light and dark themes. Reduced motion shows a still frame. Animation pauses when the page is hidden. Preferences stay in browser `localStorage` under `local.tide.v1`. The plugin doesn't upload conversations or settings.

## Mix nine species

![Nine species drawn by the plugin’s gallery renderer](docs/species.png)

Select Orca, then Thresher, and set the count to three. The lineup will be Orca, Thresher, Orca. Turn on random selection and the engine will still pick only from those two species.

## Compatibility and development

Targets the DSH `0.4.0-rc.2` web client, including the desktop app's embedded UI. Transparency depends on DSH layout markers. If a host update causes overlap, try limiting the ocean to new chats. When reporting a problem, include your DSH version, operating system, theme and display scope. Redact private details in screenshots.

With Node.js 22+ and npm, run from the project root:

```sh
npm ci
npm run check
npm run build
npm test
```

Commit the rebuilt `lib/client.js` alongside source changes. Tests compare simulation and grid behavior at 1440 × 810 and 3840 × 2160. Timings exclude browser drawing and compositing; they don't measure display FPS.

## Credits and license

- [stackedlol/ascii-sharks](https://github.com/stackedlol/ascii-sharks) · drewdi: schooling, hunting, spine motion and ASCII rasterization.
- [OGHong/dsh-theme](https://github.com/OGHong/dsh-theme) · OG Hong: DSH port, orca, theme and lifecycle integration.

This derivative adds persistent conversation backgrounds, layered transparency, a fixed 124-column grid, live preview and multi-select species cards. Distributed under the [MIT license](LICENSE). Retain the copyright and permission notices when redistributing. See [NOTICE](NOTICE.md) for upstream history.
