# V300 printed QR maintenance (2026-12-27)
The printed `visit.html` address is unchanged. The immutable paper source e15e201 remains available, and this is an in-place network compatibility maintenance, not a new model or experiment. The original school photographs and model chunks are retained. The gallery uses resized progressive JPEG versions of the same source photographs; the original school links remain. Campus full, economy and atlas files are exact byte concatenations of their existing chunks. Mobile/slow auto mode initially selects the existing economy scene; users may select full resources in the menu or via the loading retry link. The complete desktop scene and route controls stay available.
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
