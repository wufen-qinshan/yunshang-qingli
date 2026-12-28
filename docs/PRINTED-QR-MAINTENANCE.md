# V300 printed QR maintenance (2026-12-27)
The printed `visit.html` address is unchanged. The paper-v300 snapshot f7b487f and the e15e201 maintenance revision remain available, and this is an in-place network compatibility maintenance, not a new model or experiment. The original school photographs and model chunks are retained. The gallery displays inline previews, then loads original local photographs when bandwidth allows. Smaller JPEGs remain available for data saving and recovery. Campus full, economy and atlas files are exact byte concatenations of their existing chunks. Auto mode selects the economy scene with Save-Data or reported 2G/3G connections. Screen width alone no longer changes the scene; users may select full resources in the menu or via the loading retry link. The complete desktop scene and route controls stay available.
The original JS source remains in the repository. Rebuild the single public 3-D entry with official esbuild 0.25.12:
```
esbuild hotfix301-entry.js --bundle --format=esm --target=es2022 --minify --outfile=hotfix301-public.js
```
The same original 3D models, route data and public guest limitations are retained. No account, WebSocket, or GPU server is deployed through this change.

The comparison gallery additionally embeds small versions of all four real/model image pairs in its existing script, so switching displays the same source evidence without another HTTP request; high-resolution photographs upgrade in place.

2026-12-27: The original 60-second 720p film remains byte-for-byte intact. The same timeline and sound were downsampled to 144p/240p/360p H.264 + AAC fast-start MP4 for weak connections; default is 240p with a timed 144p fallback, and user-selected 720p remains available. No content or music was added.

2026-12-27 mobile overview: the existing true Three.js orbit map uses a dedicated smaller bundle and progressive, byte-identical groups of the original economy scene (38 + 51 = 89 nodes). The first group has all 34 landmark labels and the original ground; the remaining original geometry, texture details and vegetation follow. Full resource mode remains the original full GLB. On mobile the QR homepage and photo station lead to the real orbit overview first, with first-person walking still available. The 160 kbps / 650 ms local network simulation rendered the first scene in 32.39 s; real networks and phones vary. Original route example remains 406 m from south gate to academic centre.

Mobile driving maintenance: normal drive links no longer force HD; the user can still deliberately select HD. Low mobile rendering reduces pixel count and shadow effects while HD and desktop retain the existing visuals. Vehicle integration uses capped real elapsed active-frame time and original collision substeps, with low-speed steering response, controlled corner speeds, touch ownership, steering slide, and clean release. Static collision broad phase is accelerated without changing the original narrow collision checks (12,000 pose comparisons + 2,000 sweeps matched the previous implementation). Simulated 30/5 FPS trajectories matched; real Edge mobile-size touch tests at 5 FPS and below 2 FPS turned left and right, and keyboard input released correctly. Not a physical phone test. Original scene and route data were kept.
Rebuild dedicated map and walking bundles using esbuild 0.25.12:
```
esbuild map303-boot.js --bundle --format=esm --target=es2022 --minify --outfile=hotfix303-map.js
esbuild hotfix303-walk-entry.js --bundle --format=esm --target=es2022 --minify --outfile=hotfix303-drive.js
```

## Maintenance after the 303 driving fixes

The campus entrance and the 24-seat text rooms share only the selected origin and destination. The Worker is separate from the QR host. See [service boundaries](../cloud/README.md).

Automatic film selection uses 720p for forced full mode or a reported downlink of at least 6 Mbps on a regular connection, 360p on other regular mobile networks, and 144p or 240p with data saving. The player retains manual quality selection, direct download and fallback. For chapter tests use a host with HTTP Range support such as the Python server built with server/build.py.

For the full-quality regression test, server/tests/parity300.py explicitly selects full mode and waits for each original campus photograph to replace its inline preview. It checks both desktop and mobile-sized views. This does not measure physical phone performance.

## 304 landscape maintenance

The printed visit.html address and the e15e201 paper revision remain available. This maintenance changes the public map and walk renderers. It keeps the 3,614 existing planting anchors, terrain, collision data and footpath graph. The three tree forms, colour choices, forecourt flowers and planting supports are artistic approximations from the existing reference views. They do not constitute a surveyed inventory.

The walk uses spatial bins, instancing, shared canvas textures and distance levels. Near-tree caps are 18, 48 and 92 according to the renderer setting. The overview keeps the same species assignments using simplified geometry. The gate and plaza use separate seasonal flowers. The tree and garden textures are generated in memory without additional remote assets.

Use the two esbuild commands above with 0.25.12 after source changes. The legacy 303 filenames are intentional. The 304 release used the 304grove cache key. Keep server/build.py in sync when changing those URLs.

From the repository root, run `python server/tests/grove304.py` with Playwright installed. Set CAMPUS_BROWSER to msedge to use installed Edge. The test checks clearance against the project's indexed paths, per-species instance counts, all four seasonal states and five sample positions across the three walking quality levels. Triangle counts cover the tree batches only and are not FPS or physical-phone measurements.

## 305 surface and light maintenance

The public visit.html address, the paper-v300 branch, the V300 data, collision geometry and routing graph are unchanged. The walk and overview now use the 305surface cache key. Rebuild both bundles together and update their references in explore.html, map.html, portal151.js and server/build.py. The public index.html and visit.html reference the corresponding portal version.

The walk adds instanced detail at four teaching buildings, six residential courts and the academic centre. Window reflections approximate the sky, ridgeline and nearby facades. The pool projects a simplified model of the academic centre onto ripples, without rendering a second scene. These visual details are illustrative, not field measurements. A shared generated texture adds grain to stone, asphalt and turf. The road mask occupies the blue channel of the existing light texture. Grass and flowers taper off before the surrounding cells are recycled.

Run `python server/tests/surfaces305.py` from the repository root with Playwright and a Chromium browser installed. Set CAMPUS_BROWSER to msedge to use installed Edge. This checks both published entry bundles on loopback, switches lighting and seasons during a walk and checks for browser errors, blank frames and day/night brightness changes. The small touch viewport is an emulation, not a physical WeChat client.
