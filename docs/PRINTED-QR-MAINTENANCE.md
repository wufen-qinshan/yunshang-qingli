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

The campus entrance and the 24-seat text rooms share only the selected origin and destination. The Worker is separate from the QR host. See [service boundaries](../archive/cloud/README.md).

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

## 306 · 校园周边地形和室内表现

印刷二维码仍指向 visit.html，paper-v300 分支保留原始快照。主站漫游、地图和入口预取使用 306basin 缓存键。路线网络、通行数据、校园三维模型坐标和影片未改动。公开演示页仍为静态站。

### 地形复现

使用 `gis76-core.js` 的 point(825,760.5) 作为模型中心，取东经 101.734959°、北纬 36.748447°。原始高程来源见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。安装 NumPy 后用下列命令从仓库根目录复现派生数据，原始瓦片应放在仓库外。

```sh
python server/tools/ridges306.py ../N36E101.hgt.gz
```

脚本校验解压后数据摘要，在局部平面近似下从正北顺时针取 384 个方位，在 360 米至 22.6 千米范围内取 73 个对数间距的半径，用双线性插值生成 28,032 个整米高程值。渲染时，模型边界以内保持校园原地面，边界以外约 320 米逐步过渡到高程网格。相机在真实比例的模型坐标中移动，远处顶点投影到相机裁剪范围内。小屏幕或省流模式隔点取样。高程数据仅用于远景，不能用来推断校园坡度、建筑高度、现场视线或现状植被。

室内家具、走廊、窗景、投影、绿化、人物造型和东西门车道标线都是示意。窗外使用按相机观察方向变化的绘制全景，未接入实时相机。四人间、课堂及其他室内空间未使用个人资料或真实房间分配信息。

### 验证

运行 `python -B server/tests/landscape306.py`。可传入公开站点根地址作为参数。测试在独立浏览器上下文中检查楼层切换、进出室内、上课退出、行走、地形网格与步频。另运行 grove304.py、surfaces305.py、reproduce.py 和 meet270.py 验证原有功能。屏幕尺寸模拟无法代表微信真机性能。

## 307 · 篮球馆和室内互动

印刷二维码仍指向 [visit.html](https://wufen-qinshan.github.io/yunshang-qingli/visit.html)。更新部署在 main，论文留档分支 paper-v300 保持原样。球馆、设备布置和窗外景色均为模拟，未采集校内实测尺寸，不应作为遥感测量依据。

[体育运动中心](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p23&inside=1&room=court)内点击篮筐或“自由投篮”。在左侧、罚球线、右侧、弧顶四个位置练习。触屏和鼠标向上拖到篮筐松手，键盘用方向键移动白点、空格出手。首次键盘出手已对准，之后起始偏移循环变化。点击“返回球馆”或按 Esc 结束。单人练习的统计仅在当前球馆场景中保留。

- shot307.js 以米为单位，以 1/180 秒为固定步长。球和篮圈、篮板及地面简化碰撞，球在首次落地前自上而下穿过篮圈才计分。辅助线只画出自由抛物线，不预测反弹。
- rooms.js 只在交互时对门、课桌、书架等对象的包围盒做射线检测。转动视角时，指针移动超过 8 个 CSS 像素取消本次点击。室内服务均为模拟。
- 运行 `python -B server/tests/court307.py` 测试本机静态站，也可追加站点根地址测试部署。使用 Playwright 和 Chromium，环境变量 CAMPUS_BROWSER 可指定 msedge。覆盖四个投篮点、打板和碰筐、拖动和键盘、练习退出与重进、走廊开门、选座、借阅、点餐。用浏览器模拟触控，微信真机需单独验证。

## 308 · 室外植被、窗格和会车避让

[原印刷入口](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 保持不变，paper-v300 继续保存论文版本。本次只更新 main 的实时展示。树形、花境、窗饰和模拟行人行为都是视觉设计，数量表示程序生成的数据，不代表学校的树种数量、实际绿化面积或人员流量。

- [南门夏季步道](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?from=p29&to=p22&at=50&season=green) 可观察云杉轮生枝、季节花境和地砖交界。[正门雪景](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&season=snow) 可观察积雪枝梢。沿用 3,614 个树木锚点和分级显示，保留原道路网络。
- verge308.js 生成 34 段低矮花境和 5,208 丛草花，路面材质和草地共用步道遮罩。花境在玩家附近复用实例，低画质抽样，冬季隐藏花草并显示积雪。教学楼与书院玻璃增加分格和百叶。
- mobility.js 使用行进方向的局部坐标计算横向让行，跟随已有路线前进。适用于普通漫游的模拟行人和骑行者，未实现全局人群避障。突然靠近、狭窄处或高速交会仍可能穿模。
- 在仓库根目录运行 `node server/tests/landscape308.mjs` 检查花境可重复性、道路间距、树灯重叠、实例上限和三种时间步的会车。另运行 `python -B server/tests/grove304.py` 和 `python -B server/tests/surfaces305.py` 检查树木及浏览器渲染。屏幕模拟不能替代微信真机性能测试。

## 309 · 断网恢复、人物近景与同学回礼

[原印刷入口](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 保持不变。main 展示新版，paper-v300 仍保留论文归档。

- [早上七点的唐古书院](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p02&hour=7) 可在普通漫游时按 G 挥手，或从角色动作里选挥手。附近 9 米内、面前的模拟同学最多两人回应。结伴行走沿用原有可见人数上限，狭窄处仍有穿模可能。人物和行为均为本地模拟，不表示真实在线人数或实测人流。
- [角色特写](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p22&portrait=1) 也可用 R 进入。默认男生穿高原山湖图案夹克，保留原有试穿和存档。改进发丝、五官、微笑与挥手姿态。
- 漫游和完整地图先渲染主体模型，建筑细节在后台接入现有灯光。建筑下载重试失败可点“补载建筑”。启动脚本超过约 6.5 秒未到时，页面提供重新加载和轻量地图。可流式读取的关键模型连续 12 秒没有进度会重试一次。已收到的数据仍按原清单校验。弱网模式及完整画质设置沿用原偏好。
- 修改 network180.js 时同步更新两个三维 HTML 中的内联副本。修改 places.json、terrain.json 或三维源码后按上面两条 esbuild 命令重新打包，并同步入口及 server/build.py 的缓存键。
- 运行 `python -B server/tests/people309.py` 在独立浏览器上下文中延迟启动脚本和建筑、模拟建筑 HTTP 503，并检查补载、行人挥手、角色特写和保存穿搭。追加公开站点根地址可复查线上正常流程，不向公网注入故障。触摸屏模拟不能替代微信真机验证。

## 310 · 光迹短片与三维飞越

- 原二维码 [visit.html](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 不变。paper-v300 保留历史版本。原版影片 sky170.mp4 仍可通过历史网址访问。
- [60 秒短片](https://wufen-qinshan.github.io/yunshang-qingli/visit.html?film=0) 按需加载。四种 H.264 / AAC 版本共用同一时间轴。点击章节可跳转，切换清晰度会保留位置。cuts310.json 让校门、图书馆、体育馆和夜间场景连接到漫游页面。特效源代码及素材需求见 tools/film310。
- [三维飞越](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1) 在原 Three.js 地图里依次取景正南门、圆形广场、智慧学术中心、体育运动中心和全景。支持暂停、切镜、落地和退出，减少动态效果模式默认暂停。镜头为程序控制的模拟飞行。
- 运行 `python -B server/tests/film310.py`，可加站点根地址。检查选章、换画质、飞越、退出和选点。另运行 `python -B server/tests/cinema300.py https://wufen-qinshan.github.io/yunshang-qingli/` 逐章检查。三维地图使用缓存键 310light，步行包仍为 309people。

## 311 · 高原飞越与实景对照

[原印刷入口](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 不变。打开菜单中的“三维飞越”，或从《青理 · 光迹》播放器进入。保留 paper-v300 论文快照，更新 main 在线展示。

- [低空看水庭](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1&at=14&pause=1&time=sunset) 可拖动进度、切换四个时段和播放速度。镜头从南门飞往广场、学术中心和体育运动中心，再升至校园全景。全景里的落地位置在学术中心。减少动态效果模式初始暂停，播放时按站切换视图。
- 在地图上选择任一地点，点“环绕查看”可绕地标旋转。直接访问 [体育运动中心](https://wufen-qinshan.github.io/yunshang-qingli/map.html?orbit=p23)。环绕模式的箭头前后跳五秒。退出后返回原地点。
- 正南门、圆形广场中轴、学术中心水庭和体育运动中心提供左右拖动的对照视图。按需载入学校公开照片，使用手工选取的近似机位。水庭对照临时启用星夜。照片未做测量配准，不能用两侧的差异推算精度或变化量。
- path311.js 对镜头和注视点分别做单调三次 Hermite 插值。scenery311.js 复用漫游地形和细节层，飞鸟由顶点着色器驱动。完整模式的低空水庭采用 512×320 镜像相机与斜近裁剪面，离开飞越释放渲染目标。省流模式采用解析近似反射。光照、鸟群、倒影、建筑细节与飞越轨迹均系模拟，轨迹不适用于真实无人机。
- 运行 `node server/tests/path311.mjs` 检查关键帧和 1800 个相邻采样间隔。运行 `python -B server/tests/flight311.py` 检查实景、时段、进度与重复进入环绕。可附站点根地址验证线上版本。另运行 film310.py、surfaces305.py 和 people309.py。屏幕模拟未覆盖微信真机。两个三维包的缓存键均为 311sky。

### 公开案例笔记

以下参考来自 B 站公开视频的选段和简介。工程使用现有校园数据独立实现。

- [飞渡科技 · 数字孪生智慧校园](https://www.bilibili.com/video/BV19b4y1g7pz/) 的街口视角展示道路与建筑尺度。用正南门的低空镜头作为起点。
- [烈焰玫 · 成都理工大学网页 3D 校园漫游](https://www.bilibili.com/video/BV1cxCDz6E19/) 将建筑倒影与全校鸟瞰并置。把水庭反射和西宁盆地远景放在一条镜头轨迹里。
- [zybkpro · React + Three.js 交互导览](https://www.bilibili.com/video/BV1VggH6GEnU/) 展示地标定位与双模式导览，简介提到播放速度。这里保留原路网，增加环绕、可拖动的时间轴和落地入口。

## V312 · 高原雨季

论文二维码仍指向 [visit.html](https://wufen-qinshan.github.io/yunshang-qingli/visit.html)。首页菜单“探索校园”中选择“雨中青理”，或打开下面的预设。天气和校园作息为本地模拟，未接入气象站或真实课表。原始论文快照保留在 paper-v300 分支。

- [唐古书院晨雨](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p02&hour=7&weather=rain&time=dawn) 可在设置顶部切换天空和天气。第三人称步行时撑伞，骑行、第一人称、室内和特写收伞。模拟同学结伴行走会预留伞面间距，狭窄路段仍有相交可能。未同步网络玩家的天气。
- [雨后星夜](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&weather=after&time=night) 停雨后保留湿路面。使用模型坐标和现有光场纹理估算水洼、天光和路灯反射，不作真实积水、全景反射、地形排水分析。减少动效时暂停新增的风雨动画，低负载模式跳过地面水圈。
- [四人寝室雨窗](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p02&inside=1&room=bed&weather=rain) 支持直接进楼。窗上雨痕沿玻璃移动，复用原有室内渲染节奏。窗景、伞架和室内布局为示意。没有启动第二个渲染循环。
- 修复了步行速度选择框被全局样式拉伸、透明覆盖设置面板的问题。三维脚本和漫游样式缓存键更新为 312rain。
- 运行 `python -B server/tests/rain312.py`，可附站点根地址。验证桌面和触屏尺寸下的天气按钮、步行速度、室内直达、进出楼、第一人称、骑车和夜间上下车。设置环境变量 `RAIN312_SHOTS` 为已存在的目录可保存截图。另运行 people309、surfaces305、landscape306、grove304 和 flight311 回归脚本。触屏模拟不覆盖真机微信。

## V313 · 正南门步行样段（独立预览）

[样段](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&arrival=1&time=day&season=green&save=0) · [原场景](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&time=day&season=green&save=0) · [对照照片](../gate150.jpg)

两条链接都从同一地图坐标 (945,1460) 出发，使用晴昼、绿季。样段将步行相机后移并置中，保留墙面避让和第一人称切换。在设置中开启第三人称近景跟随以使用样段镜头。按住 W 穿过门楼，向两侧转头可看门房。省流入口将 save 改为 1。首页默认漫游、论文二维码及 paper-v300 不切换到样段。

根据现有南门正面照片校正两翼，补充独立门房和可通行的侧道，重画门前横向车道、石材岛和前广场，重新限制绿化范围。只在浏览器加载此样段时调整场景与门房碰撞范围。门房尺寸、背面、铺装、排水格栅等均为估计或设计，原有地形、路网和论文测量数据未变更。这是照片辅助建模，不能作为摄影测量、实测精度或三维扫描成果。

参考[简单点发布的网院漫游视频](https://www.douyin.com/video/7724698152124599595) 的 00:39 至 00:46 和 02:12，关注镜头距离、建筑遮挡及树冠层次。项目没有采用对方的素材或代码，也不推断其具体引擎。

运行 `python -B server/tests/arrival313.py`，可附公开站点根地址。桌面测试穿过门楼到达中轴，触屏测试省流入口。可设置 GATE313_SHOTS 为已有的输出目录。另运行 rain312、flight311 以验证默认路径。缓存键为 313gate。

## V314 · 从正南门走到智慧学术中心

从 [原首页](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 右上角打开「校园菜单」，在「探索校园」下选择「中轴漫步」。也可以[直接出发](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&arrival=1&stroll=1&time=day&season=green)或[从水庭开始](https://wufen-qinshan.github.io/yunshang-qingli/explore.html?place=p29&arrival=1&stop=court&time=day&season=green)。

- 漫步依次经过正南门、中轴草坪、旗台、圆形广场、水庭和智慧学术中心。操作条中间暂停或继续，两侧切换站点。触碰画面、键盘移动、打开设置或离开页面会暂停。偏离后可点「回到路线」。到达台阶上方可选择进入室内。
- 速度跟随步行设置，最后约七米减速。开启系统「减少动态效果」时需手动开始。手机与低画质保留简化水面，较宽屏幕在画质允许时使用反射相机。
- 在 V313 样段上增加草坪铺装、树木支架、花境、旗面、窗框与台阶细节，调整过街标线。上述布局和尺寸为参考已有模型所作的设计，未经实地测量。约 445 米为漫步曲线的模型长度。论文使用的路网、406 米路线示例、paper-v300 快照和默认漫游入口均未替换。
- 保持上述公开入口地址。缓存键为 314axis。重建方法见本页双入口打包命令。运行 node server/tests/axis314.mjs 检查整条路线的碰撞、过街范围与转向，再运行 python -B server/tests/axis314.py 验证桌面和触屏尺寸的首页入口、切站、进出楼及手动接管。后者可附站点根地址，AXIS_SHOTS 可指定已有截图目录。触屏模拟不覆盖真机微信。
