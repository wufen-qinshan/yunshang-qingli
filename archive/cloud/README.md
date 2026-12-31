# 青理同行（外部文字房间实验，已归档）

正式后端为 [server](../../server/)。此项目不共享正式账号或数据库，不能替代 WebSocket 三维房间。

[打开正南门到学术中心的路线](https://qingli-together.proudherb8.chatgpt.site/?from=p29&to=p22)

这是 V300 的独立维护扩展，论文初始快照仍指向 paper-v300。客端与 API 同源，独立于 GitHub Pages 和 Python 服务。

## 本地复现

使用 Node.js 24，在本目录执行以下命令。无需安装第三方依赖。

```sh
node scripts/fixtures.mjs ../..
node scripts/assemble.mjs
node scripts/test.mjs
node scripts/preview.mjs
```

预览地址为 http://127.0.0.1:18763/ 。本地预览使用内存 SQLite，移除客户端身份头，仅提供匿名查路。自动测试直接调用 Worker，使用模拟身份验证收藏隔离、访问控制、人数上限、限频、撤回及过期清理。测试结果不能代表 24 名真实用户的并发性能。

fixtures 从根目录 shared69.js、roads77.json 和 gis76-basemap.webp 生成路线与底图输入，重新生成后需再次构建。当前包含 34 个地点和 1122 组不同起终点的有向路线。地图为研究示意。源代码遵循仓库 MIT 许可，影像等非代码资源按根目录声明处理。

## 部署和身份边界

1. 在支持 Worker ESM、D1 与平台登录的环境运行 dist/server/index.js。先向独立 D1 数据库应用 drizzle/0000_meeting.sql，绑定名称为 DB。仅发布构建好的 Worker，测试脚本不进入服务。
2. 本站使用 ChatGPT Sites 的登录与退出路径。仅在该站点的 Sites 调度网关已隔离源站、剥离客户端身份头时，才在服务端设置 TRUSTED_SITES_ORIGIN=https://qingli-together.proudherb8.chatgpt.site。缺省、其他源、多个用户 ID 均视为访客。必须由可信网关剥离外部同名请求头，再为已登录用户写入 oai-authenticated-user-id。其他托管平台须替换身份适配，禁止直接信任浏览器传入的身份。服务不处理邮箱、密码、真实定位或校园认证。
3. GET /api/health 检查数据库，GET /api/route?from=p29&to=p22 应返回 406 米、约 6 分钟。GET /api/me 匿名时只返回 signedIn=false。写操作要求登录、同源、JSON 与 X-Qingli 头。
4. 迁移站点时修改根目录 together300.js、入口页的链接及 src/client.js 的校园回跳地址。前端只传地点编号，不转移本地收藏、账号或房间密钥。

## 数据行为

每个账号可同时发起 6 个房间。持邀请链接的登录用户可以加入，最多 24 人。请只把链接发给可信的同行者。房间按席位显示，无公开房间列表。消息 140 字符以内，最短间隔 1.8 秒。前台每 5 秒轮询，保留最近 100 条，每次显示最新 50 条。退出界面保留席位，房主结束房间会删除关联记录。24 小时后房间不可访问，后续创建房间时分批清理过期记录。云收藏保留到用户取消为止。

文字房间不传输三维位置。原有 2–8 人 WebRTC 直连与自建 Python WebSocket 是独立实验。未经真实账号、多地区网络及并发负载测试，不承诺生产服务等级。
