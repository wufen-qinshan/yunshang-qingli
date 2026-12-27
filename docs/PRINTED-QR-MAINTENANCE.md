# V300 printed QR maintenance (2026-12-27)
The printed `visit.html` address is unchanged. The immutable paper source e15e201 remains available, and this is an in-place network compatibility maintenance, not a new model or experiment. The original school photographs and model chunks are retained. The gallery uses resized progressive JPEG versions of the same source photographs; the original school links remain. Campus full, economy and atlas files are exact byte concatenations of their existing chunks. Mobile/slow auto mode initially selects the existing economy scene; users may select full resources in the menu or via the loading retry link. The complete desktop scene and route controls stay available.
The original JS source remains in the repository. Rebuild the single public 3-D entry with official esbuild 0.25.12:
```
esbuild hotfix301-entry.js --bundle --format=esm --target=es2022 --minify --outfile=hotfix301-public.js
```
The same original 3D models, route data and public guest limitations are retained. No account, WebSocket, or GPU server is deployed through this change.

The comparison gallery additionally embeds small versions of all four real/model image pairs in its existing script, so switching displays the same source evidence without another HTTP request; high-resolution photographs upgrade in place.

2026-12-27: The original 60-second 720p film remains byte-for-byte intact. The same timeline and sound were downsampled to 144p/240p/360p H.264 + AAC fast-start MP4 for weak connections; default is 240p with a timed 144p fallback, and user-selected 720p remains available. No content or music was added.
