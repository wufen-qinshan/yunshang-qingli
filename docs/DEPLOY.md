# 部署边界

GitHub Pages 用根目录的 visit.html 作为论文二维码入口，不运行 Node.js 和 Python 服务。新全栈版使用 8820 端口，入口命令为 `docker compose -f fullstack/compose.yaml up --build --wait`。详见[全栈版部署与测试](../fullstack/README.md)。不要将下文的 SQLite 环境变量、接口和代理设置用于 NestJS。

下文记录兼容版。其后端以单进程为单位部署，房间状态在内存，数据库保存在私有持久目录。测试使用临时数据。请勿向仓库提交生产数据、密钥或真实用户聊天记录。

## 外部文字房间（归档实验）

[青理同行](https://qingli-together.proudherb8.chatgpt.site/) 是独立的 Worker + D1 服务，使用平台身份登录。构建及安全要求见 [cloud/README.md](../archive/cloud/README.md)。外站与两种自建服务均不互通。更新公网三维打包脚本时须同时核对 server/build.py 的入口替换，并重新执行双浏览器联机测试，避免把访客脚本混入自建服务。

## 本机容器演示

仓库根目录执行 `docker compose up --build --wait`，访问 http://127.0.0.1:8818/ 。本机端口须空闲，Host 与 Origin 使用该地址。容器内的校园服务以 UID 10001 运行，持久卷挂在 /var/lib/qingli。仅 Compose 演示配置显式设置 CAMPUS_LOCAL_DEMO=1 以允许容器内监听，宿主机只发布回环端口。不要与不可信容器共用网络。

CI 在独立运行器中注册随机测试账号，强制重建容器后登录，验证 SQLite 持久化。该测试会重启服务，仅用于隔离的测试项目。公网部署请用下方独立配置，不设置 CAMPUS_LOCAL_DEMO。

## 兼容版后端 · aiohttp + SQLite（自建）

1. 按 README 构建。使用独立主机、HTTPS 域名和持久化存储。设置 CAMPUS_PUBLIC_ORIGIN 为 HTTPS 源地址（无路径），设置 CAMPUS_DATA 为可写的私有绝对路径。以密钥管理器注入 CAMPUS_INVITE_KEY，值为 24 到 96 个 URL 安全字符，建议使用 Python secrets.token_urlsafe(32) 生成。
2. 在服务端配置 CAMPUS_SMTP_HOST、CAMPUS_SMTP_USER、CAMPUS_SMTP_PASSWORD，默认 SMTP_SSL 端口 465，可用 CAMPUS_SMTP_PORT 调整。禁止将这些值写入静态网页、镜像或日志。未配置时公网模式拒绝启动。
3. 在同一主机运行 python server/live300.py --quiet，默认监听 127.0.0.1:8818。用 Caddy 或等价反向代理终止 TLS，保留 Host 和 Origin 并转发 WebSocket。示例配置如下。
   
   ```
   campus.example.org {
       reverse_proxy 127.0.0.1:8818 {
           header_up X-Real-IP {remote_host}
       }
   }
   ```

4. 可选容器构建命令为 docker build -t qingli:v300 . 。运行时传入上述环境变量，挂载可写给 UID 10001 的私有持久卷到 /var/lib/qingli，仅把容器端口映射到代理所在的私网。未启用演示模式时，容器仅在完整配置公网模式后监听所有容器接口。PORT 默认 8818。探针 GET /healthz 必须携带正确域名。
5. 仅私下发送带 #join= 邀请密钥的首页地址。密钥可供持有者加入，轮换密钥可撤销邀请。控制台、移动配对接口、遥感推理与本机模型工作台不对公网开放。单机演示不适合直接开放给任意注册用户。正式运营前还需完善限流、备份、隐私政策、内容治理与容量测试。

## 兼容版账号安全

默认按 TCP 对端地址限流，忽略客户端自带的转发头。仅当后端只接受指定代理的请求，且代理覆盖 X-Real-IP 时设置 CAMPUS_TRUSTED_PROXY 为代理的单个 IP。上述 Caddy 同机示例为 127.0.0.1。来自该代理的地址缺失或格式无效时拒绝请求。不要把可被访客直接访问的主机设成可信代理。

登录、注册、重置和注销共用 5 分钟滑动窗口，每邮箱 6 次、每 IP 12 次、单进程 60 次。成功仅清空相应邮箱计数。发码独立限制每 IP 5 分钟 6 次，注册和重置验证码按用途隔离，5 分钟过期，最多尝试 5 次。计数和验证码保存在内存中，重启清空，不能跨进程共享。

密码重置须启用 SMTP。POST /api/send-reset-code 只需 email，响应不返回验证码。POST /api/reset-password 接收 email、code 和新 password。成功后撤销此账号全部会话、移动配对和在线连接，保留收藏。POST /api/delete-account 需要有效会话、当前 password 和布尔值 confirm=true。注销删除本服务数据库里的账号、收藏、配对、报名、任务、反馈提案和关联社交内容。已发布的地图修订、浏览器本地数据、外部实验站和离线备份不受影响。所有写请求须来自同源并使用 JSON。
