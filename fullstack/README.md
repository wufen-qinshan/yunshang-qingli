# 云上青理全栈演示

## 从空环境启动

在仓库根目录运行。需要 Docker 和 Compose v2，首次构建需要访问镜像仓库、npm 和 PyPI。

```sh
docker compose -f fullstack/compose.yaml up --build --wait
docker compose -f fullstack/compose.yaml ps
```

- 打开 [校园首页](http://127.0.0.1:8820/)，点击右上角「账号」，用虚构邮箱和独立测试密码注册。使用地址中的 127.0.0.1，Host 和 Origin 必须匹配。
- 从顶部「游戏」进入[游戏大厅](http://127.0.0.1:8820/campus.html?play=lobby)。[自由驾驶](http://127.0.0.1:8820/campus.html?play=drive)支持方向键、WASD 或屏幕箭头，停车后按 F 上下车。暂停菜单可选车辆、衣橱、建筑、追捕设置和同行聊天。大厅还提供校园接驳、星野邮差、雨夜驾驶、四章「高原来信」和四条探索任务。
- 点「进入校园」打开[三维校园](http://127.0.0.1:8820/campus.html)，小屏默认进入俯瞰总览。点左上角校徽返回首页。「导览 → 探索」提供衣橱、建筑与室内、助手和天气场景。原版首页、宣传片、实景、足迹和 GIS 在另一个标签页打开。游戏进度与衣橱使用原来的本机存储。登录后同房间可同步附近角色和车辆，任务与追捕由各自浏览器运行。
- 首页选中地标后点击距离可带入目的地。也可以打开[校园导航](http://127.0.0.1:8820/campus.html?panel=route)（手机在右上角菜单里），从正南门到智慧学术中心预计 406 米、6 分钟。点击「在三维中出发」查看引导。点「收藏」，刷新后从「账号」重新打开。
- 用另一个浏览器配置文件创建第二个账号。两人从正南门进入同一个房间，例如 campus。试发全房间消息，在附近挥手，再让一人离开。普通新标签页会共用 Cookie，请使用独立配置文件。
- 在 [Swagger](http://127.0.0.1:8820/docs) 查看请求结构，先在校园页登录，再在同一浏览器访问接口。查看 [OpenAPI JSON](http://127.0.0.1:8820/docs-json) 或 [服务健康状态](http://127.0.0.1:8820/api/health)。
- 用 `docker compose -f fullstack/compose.yaml logs campus routing` 排查故障。用 `docker compose -f fullstack/compose.yaml down` 停止，保留 MySQL 数据卷。演示环境重启后需要重新登录。

GitHub Pages 上的 [论文访客站](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) 仍然使用本机收藏与外部文字房间。旧的 [SQLite 自建版](../docs/DEPLOY.md) 保留好友、动态、管理等模块。三个入口不会互相导入账号或收藏。在本机可打开[访客站](http://127.0.0.1:8820/visit.html)对照。首页菜单的「访客导航」只使用本机收藏。

## 一次请求怎样走完

```text
浏览器 127.0.0.1:8820
  React + TypeScript  ← 同源消息 →  Three.js 场景
       │ HTTP + WebSocket
       ▼
  NestJS ── MySQL 8.4     账号、个人路线
       ├── Redis 7       会话、限流、验证码、去重、路线缓存
       └── Python aiohttp  只读路网与最短路径
```

1. [构建脚本](build.mjs) 从已发布资源清单复制静态文件。[首页模板适配](web/landing.mjs)从 visit.html 生成本机首页，复用校园线稿、实景夜色、地标和短片。用户选择漫游、游戏或账号等入口后才加载 campus.html。旧链接 /?play=drive 和 /game.html 仍可用。React 入口在 [web/main.tsx](web/main.tsx)，[场景适配器](web/bridge.ts) 只在内嵌漫游包替换旧联机模块。原来的访客包和 visit.html 不会被改写。
2. 切换账号、路线、同行面板时保留 iframe。React 负责表单、会话和 WebSocket，[渲染层](../peers.js) 负责远端角色、气泡和动作。双方用 postMessage 交换 [TypeScript 消息](contracts.ts)，同时核对来源窗口和源地址。场景仍保留原来的操作按钮与室内界面。iframe 是渲染生命周期边界，同源代码仍然互信。
3. [NestJS 控制器](api/controller.ts) 校验参数和会话。路线请求示例为 [GET /api/route?from=p29&to=p22](http://127.0.0.1:8820/api/route?from=p29&to=p22)。命中 Redis 时直接返回，否则转交内部路网服务，结果缓存 300 秒。
4. 构建时 [graph.mjs](graph.mjs) 从现有 walk.js 导出 34 个入口和 238 条边。[Python 服务](routing/service.py) 使用 Dijkstra 计算路线，返回模型坐标、分段道路、距离和分钟数。三维场景仍按相同图和起终点在本地绘制路线。测试对照全部 1,122 组有向起终点的距离、时间和端点。模型距离不能用于实地精度证明。

## 账号与数据

| 方法 | 路径 | 行为 |
| --- | --- | --- |
| GET | /api/me | 用户、收藏与邮件验证开关，访客 user 为空 |
| POST | /api/code、/api/register、/api/login | 获取验证码、注册、登录 |
| POST | /api/reset、/api/logout、/api/erase | 重置密码、撤销当前登录、验证密码并永久注销 |
| POST | /api/save、/api/remove | 按当前账号和有向起终点保存或移除收藏 |
| GET | /api/health、/api/route | 依赖检查、步行路线 |

所有写请求使用同源 JSON。密码采用独立随机盐和 scrypt。JWT 只放在 HttpOnly、SameSite=Strict 的 Cookie 中，有效期两小时。服务同时校验签名、签发方、受众、Redis 会话和数据库账号修订号。退出撤销当前会话，重置使旧会话失效，注销通过外键级联清除个人收藏。房间对撤销事件立即断线，并每十秒复查会话。

注册、登录、重置和注销共享五分钟固定窗口，每个 TCP 对端地址 12 次、每个邮箱 6 次，成功也计数。发码另计，每地址 6 次、每邮箱 3 次。验证码按用途区分，五分钟过期，成功使用后原子删除。处于同一个代理或容器网关后的用户可能共享额度。若返回 429，请等窗口到期。

## 同行协议

登录后同源连接 `/api/live?room=campus`。房间号为 1 到 24 位小写字母、数字、横线或下划线。知道房间号的账号均可加入。每账号同时一个连接，每房间最多 30 人，单进程最多 120 人。这些是配置上限，未作满载性能承诺。

| 方向 | 消息 | 行为 |
| --- | --- | --- |
| 服务端 → 页面 | hello、peers | 连接确认、房间总人数及同区 45 米内的其他角色 |
| 场景 → 服务端 | move、away | 模型位置、朝向、载具等，离开场景时清除位置 |
| 双向 | say | 全房间 room 或附近 nearby，文本上限 80 个 UTF-16 单元，间隔至少 1 秒 |
| 双向 | gesture | 同区附近的挥手等动作 |
| 服务端 → 页面 | error | 输入或频率错误 |

服务端最多每 125 毫秒推送一次有变化的可见列表，12 秒无位置更新后移出附近列表。消息 nonce 在 Redis 保留 120 秒用于去重。页面保留最近 80 条消息，离开房间清空。房间和实时位置只在单个 NestJS 进程中存在，坐标由客户端上报，未做权威物理校验。关闭码 4000、4001、4009、4013 分别代表房间号错误、需登录、重复连接、容量已满。

## 环境与限制

Compose 仅向宿主机回环地址发布 8820。MySQL、Redis 和 Python 服务使用容器网络。默认 CAMPUS_DEMO=1、测试数据库口令和临时签名密钥，仅适合本机。首次启动自动建表，没有自动升级旧表或导入 SQLite 的流程。Redis 未启用持久化，重启会丢失会话和短期状态。

| 变量 | 用途 |
| --- | --- |
| MYSQL_PASSWORD、MYSQL_HOST | MySQL 连接，数据库和用户均为 campus。创建数据卷后单改变量不会更改已有口令 |
| REDIS_URL、ROUTING_URL | 默认 redis://redis:6379 和 http://routing:8080 |
| CAMPUS_ORIGIN | 默认 http://127.0.0.1:8820，无尾斜杠 |
| CAMPUS_SMTP_URL、CAMPUS_SMTP_FROM | SMTP 和发件地址。默认关闭邮件验证与密码找回 |
| CAMPUS_JWT_SECRET | 非演示环境使用至少 32 字符的高熵随机密钥 |

上表说明应用读取的变量。自带 Compose 只转入数据库口令和邮件配置，固定为本机演示。非演示启动要求 HTTPS 源地址、SMTP 和签名密钥。公开运行还需独立配置 TLS、可信代理和真实客户端限流、私网访问控制、数据库备份与迁移、内容治理和容量测试。不要直接公开演示端口或将密钥放入仓库。

## 复现 CI

以下命令使用 Node.js 24、Python 3.14 和 Docker，从仓库根目录执行。测试会创建虚构账号、消耗限流额度并重启测试服务，使用独立测试项目和空闲端口。确保没有其他实例占用 8820、8025，清除外部邮件配置。请勿在已有用户的服务上运行。

```sh
npm ci --prefix fullstack
npm run build --prefix fullstack
npm test --prefix fullstack
python -m pip install aiohttp==3.14.5 playwright==1.65.1
python -m playwright install chromium
python fullstack/routing/test_service.py
docker compose -p campus-check -f fullstack/compose.yaml up --build --wait
node fullstack/tests/acceptance.mjs
python fullstack/tests/browser.py
python fullstack/tests/games.py
docker compose -p campus-check -f fullstack/compose.yaml down
docker compose -p campus-check -f fullstack/compose.yaml -f fullstack/compose.mail.yaml up --wait
node fullstack/tests/acceptance.mjs --mail
docker compose -p campus-check -f fullstack/compose.yaml -f fullstack/compose.mail.yaml down
```

构建产物写入 fullstack/dist，不提交。浏览器测试同时打开两个独立 Chromium 上下文，手机端为触屏视口模拟。邮件测试将 SMTP 接到本机 Mailpit，验证注册、找回、旧会话失效、验证码不能复用和邮箱限流。它不验证真实邮箱投递。测试结束后保留测试数据库卷。
