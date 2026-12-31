# 部署边界

GitHub Pages 用根目录的 visit.html 作为论文二维码入口，不运行 Python。后端以单进程为单位部署，房间状态在内存，数据库保存在私有持久目录。测试使用临时数据。请勿向仓库提交生产数据、密钥或真实用户聊天记录。

## 外部文字房间（归档实验）

[青理同行](https://qingli-together.proudherb8.chatgpt.site/) 是独立的 Worker + D1 服务，使用平台身份登录。构建及安全要求见 [cloud/README.md](../archive/cloud/README.md)。外站与正式版不互通。更新公网三维打包脚本时须同时核对 server/build.py 的入口替换，并重新执行双浏览器联机测试，避免把访客脚本混入自建服务。

## 正式后端 · aiohttp + SQLite（自建）

1. 按 README 构建。使用独立主机、HTTPS 域名和持久化存储。设置 CAMPUS_PUBLIC_ORIGIN 为 HTTPS 源地址（无路径），设置 CAMPUS_DATA 为可写的私有绝对路径。以密钥管理器注入 CAMPUS_INVITE_KEY，值为 24 到 96 个 URL 安全字符，建议使用 Python secrets.token_urlsafe(32) 生成。
2. 在服务端配置 CAMPUS_SMTP_HOST、CAMPUS_SMTP_USER、CAMPUS_SMTP_PASSWORD，默认 SMTP_SSL 端口 465，可用 CAMPUS_SMTP_PORT 调整。禁止将这些值写入静态网页、镜像或日志。未配置时公网模式拒绝启动。
3. 在同一主机运行 python server/live300.py --quiet，默认监听 127.0.0.1:8818。用 Caddy 或等价反向代理终止 TLS，保留 Host 和 Origin 并转发 WebSocket。示例配置如下。
   
   ```
   campus.example.org {
       reverse_proxy 127.0.0.1:8818
   }
   ```

4. 可选容器构建命令为 docker build -t qingli:v300 . 。运行时传入上述环境变量，挂载可写给 UID 10001 的私有持久卷到 /var/lib/qingli，仅把容器端口映射到代理所在的私网。容器入口仅在完整配置公网模式时监听所有容器接口。PORT 默认 8818。探针 GET /healthz 必须携带正确域名。
5. 仅私下发送带 #join= 邀请密钥的首页地址。密钥可供持有者加入，轮换密钥可撤销邀请。控制台、移动配对接口、遥感推理与本机模型工作台不对公网开放。单机演示不适合直接开放给任意注册用户。正式运营前还需完善限流、备份、隐私政策、内容治理与容量测试。
