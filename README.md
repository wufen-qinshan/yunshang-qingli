# 云上青理

[![Campus checks](https://github.com/wufen-qinshan/yunshang-qingli/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wufen-qinshan/yunshang-qingli/actions/workflows/ci.yml)

以青海理工学院为例的三维校园导览与多人交互原型。可在浏览器里选起终点、查看分段路线、漫游或模拟驾驶。

[进入三维校园](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) · [轻量导览](https://yunshang-qingli.proudherb8.chatgpt.site/guide300/) · [实验复现](docs/REPRODUCE.md) · [部署说明](docs/DEPLOY.md) · [微信真机验收清单](docs/wechat-checklist.md)

[水庭晚霞](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1&at=14&pause=1&time=sunset) · [三维飞越](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1) · [播放《青理 · 光迹》](https://wufen-qinshan.github.io/yunshang-qingli/visit.html?film=0) · [论文初始版本](https://github.com/wufen-qinshan/yunshang-qingli/tree/f7b487fb9f33a3c87f23a311b7a015cb10024ac4)

[青理同行](https://qingli-together.proudherb8.chatgpt.site/) · [外部文字房间实验说明](archive/cloud/README.md)

主站是 GitHub Pages 访客版。选好起终点后，可点「收藏到本机」，或打开外部实验站「青理同行」。跳转只携带起终点编号，本机收藏不会自动上传。外站通过 ChatGPT 登录后可另存路线、加入邀请制文字房间，不同步三维人物。

## 推荐演示 · React 与 NestJS 全栈版

安装 Docker 和 Compose v2 后执行以下命令。首次运行需要联网拉取依赖和镜像。

```sh
git clone https://github.com/wufen-qinshan/yunshang-qingli.git
cd yunshang-qingli
docker compose -f fullstack/compose.yaml up --build --wait
```

打开 [全栈版校园](http://127.0.0.1:8820/) 和 [Swagger 接口文档](http://127.0.0.1:8820/docs)。从首页右上角「账号」使用虚构邮箱和独立测试密码注册。切到「路线」页，选一条路线，点「收藏」，再从「账号」打开它。用另一个浏览器配置文件注册第二个账号，双方在正南门加入同一个房间，查看对方角色和消息。停止服务用 `docker compose -f fullstack/compose.yaml down`，保留 MySQL 数据卷。

React 和 Three.js 通过同源消息通信。NestJS 处理账号、路线收藏、WebSocket 房间和路网查询，MySQL 保存账号与收藏，Redis 负责会话撤销、限流、验证码与缓存，Python 服务计算步行路线。选用 NestJS 是为了让前后端共享 TypeScript 类型，同时保留现有三维引擎和 Python 路网处理。见[架构、接口和复现实验](fullstack/README.md)。

全栈版仅在本机演示，默认不发送邮件。它与访客站、下方兼容版和归档的 Worker + D1 使用独立数据，旧账号和收藏没有迁移。原有好友、动态和管理功能仍在兼容版中。

## 兼容版 · aiohttp 与 SQLite

安装 Docker 和 Compose v2 后，克隆本仓库，进入仓库根目录执行 `docker compose up --build --wait`。首次运行会下载镜像与依赖。打开 [本机校园](http://127.0.0.1:8818/)，使用虚构邮箱和独立测试密码注册。可用两个浏览器配置文件演示联机。只运行 Docker 时，宿主机无需另装 Node.js 或 Python。

`docker compose ps` 查看健康状态，`docker compose logs campus` 查看日志，`docker compose down` 停止服务并保留 SQLite 数据卷。默认仅发布到宿主机 127.0.0.1，演示环境不发邮件，密码重置不可用。请勿把本机演示配置直接对外开放。公网模式另见[部署说明](docs/DEPLOY.md)。

### 兼容版源码启动

安装 Python 3.14、Node.js 24（含 npm）和 Git。推荐先创建并激活独立虚拟环境。仅运行自建服务时可以使用已提交的网页资源，不需要安装 Node.js。

```sh
git clone https://github.com/wufen-qinshan/yunshang-qingli.git
cd yunshang-qingli
python -m pip install -r server/requirements-v300.txt
npm run release
python server/live300.py
```

访问 http://127.0.0.1:8818/ 。仅运行自建服务时用 `python server/build.py` 代替 `npm run release`。若端口已占用，可加 `--port 8821`。首次运行自动创建本机空数据库。请使用虚构的测试账号和独立密码，本机默认不发邮件。按 Ctrl+C 退出。

## 回归测试

每次推送和 PR 会在 Linux 上重建两次、比对产物，并检查路网、中轴几何与六站操作、地图渲染、房间隔离与双端重连、账号安全和访客收藏。全栈作业另起 MySQL、Redis、路网和 NestJS 容器，检查双浏览器联机和模拟邮件重置。点击上方徽章查看运行记录。运行 `npm test` 可检查几何与镜头，浏览器及服务端测试见[复现步骤](docs/REPRODUCE.md)。

## 访客站与兼容版构建

在仓库根目录执行 `npm run release` 即可重建发布产物。首次运行需要网络。它先用 `npm ci` 按 package-lock.json 安装 esbuild 0.25.12，再运行 `npm run build`。开发时依赖不变可直接运行后者。

| 输入 | 输出 | 用途 |
| --- | --- | --- |
| tools/build.mjs 列出的首页脚本和样式 | homepage.js、homepage.css | 访客版首页，保留原脚本顺序和画廊预览 |
| hotfix303-walk-entry.js、walk303-boot.js 及依赖 | hotfix303-drive.js | 访客版三维漫游 |
| map303-boot.js 及依赖 | hotfix303-map.js | 访客版三维地图 |
| assets/model-parts/ 二进制分片 | hotfix301-campus-full.mesh、hotfix301-campus-lite.mesh、hotfix301-ground.mesh | 按顺序拼接，核对模型长度、摘要与预加载地址 |
| server/web-files.json、根目录资源、server/overlay/ | server/tools/v300.zip 及 v300.sha256 | 自建版，优先使用账号和联机模块 |

`tools/build.mjs` 使用 ESM、ES2022 和压缩选项。首页样式、脚本和三维入口按文件内容生成缓存参数，构建时同时更新 index.html、visit.html、explore.html 和 map.html。只重建静态资源可运行 `npm run web`。GitHub Pages 直接发布仓库文件，提交源码时须一起提交生成的静态资源。自建版 ZIP 和数据库不入库。模型分片、独立网格、图片和影片是构建输入，构建不要求 Blender 或本机影像。

## 访客站性能对照

[原始样本](docs/results/performance.json) 取自 Windows、Edge 158、390 × 820 触屏模拟。对照 [阶段 1](https://github.com/wufen-qinshan/yunshang-qingli/tree/d6b3d91) 和 [优化后的页面](https://github.com/wufen-qinshan/yunshang-qingli/tree/bec202d)，使用本机 HTTP 服务，每次 GET 额外等待 80 毫秒，不限制吞吐量。两版各预热一次，再交替用新浏览器上下文各测 7 次，报告中位数。

| 项目 | 优化前 | 优化后 |
| --- | ---: | ---: |
| 访客首页外链脚本和样式表数量 | 18 | 3 |
| 首次内容绘制 FCP | 228 ms | 216 ms |
| DOMContentLoaded 结束 | 436 ms | 242 ms |
| 从导航开始到点击菜单并显示导航按钮 | 574 ms | 389 ms |
| 完整场景主网格 | 1,001,107 B | 908,588 B |
| 建筑细节 | 622,742 B | 561,330 B |
| 漫游角色 | 990,583 B | 958,522 B |
| 三份模型合计 | 2,614,432 B | 2,428,440 B |

首页合并资源后菜单操作耗时下降约 32.2%。首次内容绘制仅相差 12 毫秒，受设备负载影响。外链数量仅统计 HTML 声明的脚本和样式。上述时间不包含三维世界加载，也不能代表公网、微信真机或实际用户体验。

模型用 Zopfli 0.4.0 以 5 轮迭代重新编码 gzip，合计减小 7.1%。对比脚本会逐字节检查三份模型解压结果。地面纹理、省流模型和视频未计入。构建使用已提交的压缩输入，无需安装 Zopfli。

安装[浏览器测试依赖](docs/REPRODUCE.md)后，在仓库根目录执行 `python tools/benchmark.py`。脚本从 Git 历史导出阶段 1 的提交到临时目录，测完自动清理。浅克隆缺少该提交时，可用 `python tools/benchmark.py 旧版目录` 指定已有的阶段 1 副本。

## 目录和服务边界

| 目录或入口 | 能力 |
| --- | --- |
| 根目录、GitHub Pages | 访客版三维模型、道路、导览、角色和单机驾驶 |
| archive/legacy/ | 旧首页、历史脚本和发布记录，退出正式构建 |
| archive/cloud/ | 独立实验，Worker + D1，文字房间上限 24 人 |
| fullstack/ | React、TypeScript、NestJS、MySQL、Redis、Python 路网和容器联调测试 |
| server/ | 兼容版 aiohttp、SQLite、注册登录、收藏、社交、WebSocket 房间与位置同步，单房间上限 30 人，进程上限 120 人，均为配置值 |
| server/overlay/ | 服务器构建时启用的客户端代码，静态站不加载 |
| server/tests/ | 全路网一致性、协议和双浏览器交互测试 |
| server/tools/、server/local_ai/ | 可选研究脚本，需要独立环境和自备模型 |

GitHub Pages 运行访客版，账号和三维联机需要运行上方所述自建服务。研究脚本另需自备运行环境。地图与模型是研究用示意，不能代替现场测量或实际安全导航。校园实景、短片和三维场景包含在下载包中，所有非代码素材的权利归原权利人。

原创代码采用 [MIT](LICENSE)。[第三方声明及非代码资源范围](THIRD_PARTY_NOTICES.md) · [引用信息](CITATION.cff)
