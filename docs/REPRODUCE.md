# 复现实验与引用范围

本页记录论文访客站与 SQLite 兼容版实验。NestJS 和 MySQL 的集成实验见[全栈版说明](../fullstack/README.md)。

在项目根目录执行 README 中的兼容版源码安装与构建步骤。测试会启动临时回环服务，正常运行时无需另开服务器。请在独立环境内运行，勿设置正式服务的 SMTP、模型和数据目录变量。

```sh
python -m pip install playwright==1.65.1
python -m playwright install chromium
python server/tests/assets.py
python server/tests/reproduce.py
python server/tests/hub270.py
python server/tests/meet270.py
python server/tests/accounts.py
python server/tests/account_ui.py
python server/tests/guest.py
python server/tests/axis314.py
python server/tests/film310.py
```

Windows 有 Edge 时，可在 PowerShell 设置 `$env:CAMPUS_BROWSER='msedge'` 跳过浏览器安装。文件名中的 270 是协议来源版本，测试加载当前构建的 v300.zip。保留 Python 断言，勿使用 -O。账号测试使用临时数据库与模拟邮件。访客、漫步和短片脚本可传入公开站点根地址作为首个参数。浏览器测试与[微信真机验收](wechat-checklist.md)分开记录。

GitHub Actions 使用无独立显卡的 Linux 运行器。设置 `CAMPUS_SOFTWARE_RENDERING=1` 时，访客、六站和双浏览器房间用例使用 0.5 倍设备像素比和流畅画质，CSS 视口保持原尺寸。断言仍验证真实的 WebGL 渲染、点击、状态切换及 WebSocket 消息。默认本机运行不设置这个变量。首页性能数据使用独立脚本，见 [README](../README.md)。

## 路线一致性

[本次结果 JSON](results/routes-v300.json) 来自 Windows、Python 3.14、Edge 与公开素材构建。复跑输出在 `server/work/v300/audit-routes.json`。保存环境和源码版本以便比较。

1. 34 个地点去掉同一地点后共 34 × 33 = 1,122 组有方向的起终点。遍历三维路网与二维地图，检查路线形状、时间、分段里程合计、反向路径和距离差。
2. 对 238 条边按不超过 0.25 模型米采样，共 44,688 次可通行性检查。各条路线另取 5 个进度点检查投影和引导。两套实现的最大里程差约 0.497 米，在 0.51 米的程序容差内。它反映内部数值一致性，无法估计真实定位误差。
3. 每组各关闭原路径中间的一条边，1,117 组可绕行，5 组在所选封路情景下无替代路径。该实验没有枚举所有道路故障。
4. 协议测试使用临时数据库和模拟客户端，共有 32 个已认证的并发套接字，单房间容量为 30。交互测试使用两个隔离的浏览器上下文，检查会合、聊天和断线恢复。上述结果不能推断公网容量、实际用户数或校园人群行为。

## 可选研究代码

- server/tools/sam78_infer.py 与 sam78_vector.py 实现分割试验与矢量输出。自备 [SAM 2.1 Tiny](https://huggingface.co/facebook/sam2.1-hiera-tiny) 指定版本和获授权的影像切片，放入 server/work/geoai78 下相应子目录。
- server/tools/change79.py、adapt79.py 与 v105_geo/ 包含双时相处理和地理配准。需自行取得 [AdaptFormer](https://huggingface.co/deepang/adaptformer-LEVIR-CD) 及样本。版本和校验值见脚本。依赖另含 NumPy、PyTorch、Transformers、safetensors、Rasterio 和兼容的 GPU 环境。原始样本与模型不随仓库提供，无法直接复现原始影像实验。
- server/local_ai/ 是 Windows 可选本机意图分类器。需自行安装 Node.js 依赖和对应的 Qwen2.5 1.5B GGUF 权重，路径见 worker.mjs。缺失时主程序仍可运行。
- 引用时请注明 V300、使用的源码提交或发布包 SHA-256、访问日期、测试环境及样本规模。原始本机包与公开素材构建的散列值不同。
