# 云上青理 · V300

以青海理工学院为例的三维校园导览与多人交互原型。可在浏览器里选起终点、查看分段路线、漫游或模拟驾驶。

[进入三维校园](https://wufen-qinshan.github.io/yunshang-qingli/visit.html) · [轻量导览](https://yunshang-qingli.proudherb8.chatgpt.site/guide300/) · [实验复现](docs/REPRODUCE.md) · [部署说明](docs/DEPLOY.md)

[水庭晚霞](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1&at=14&pause=1&time=sunset) · [三维飞越](https://wufen-qinshan.github.io/yunshang-qingli/map.html?flight=1) · [播放《青理 · 光迹》](https://wufen-qinshan.github.io/yunshang-qingli/visit.html?film=0) · [论文初始版本](https://github.com/wufen-qinshan/yunshang-qingli/tree/f7b487fb9f33a3c87f23a311b7a015cb10024ac4)

[青理同行](https://qingli-together.proudherb8.chatgpt.site/) · [云端服务源码、数据边界与复现](cloud/README.md)

在校园导航选择起终点，点「云收藏与同行」。访客可查路线，使用 ChatGPT 登录后可跨设备收藏路线、创建邀请制文字房间。浏览器里的旧存档不会自动上传。

## 本机快速启动

使用 Python 3.14，在解压后的项目根目录运行。推荐先创建并激活独立虚拟环境。

```sh
python -m pip install -r server/requirements-v300.txt
python server/build.py
python server/live300.py
```

访问 http://127.0.0.1:8818/ 。若端口已占用，可加 `--port 8820`。首次运行自动创建本机空数据库。请使用虚构的测试账号和独立密码，本机默认不发邮件。按 Ctrl+C 退出。

| 目录或入口 | 能力 |
| --- | --- |
| 根目录、GitHub Pages | 访客版三维模型、道路、导览、角色和单机驾驶 |
| cloud/ | Worker、D1、平台身份、路线收藏与 24 人文字房间 |
| server/ | aiohttp、SQLite、注册登录、收藏、社交、WebSocket 房间与位置同步 |
| server/overlay/ | 服务器构建时启用的客户端代码，静态站不加载 |
| server/tests/ | 全路网一致性、协议和双浏览器交互测试 |
| server/tools/、server/local_ai/ | 可选研究脚本，需要独立环境和自备模型 |

GitHub Pages 运行访客版，独立的青理同行服务提供云收藏与文字房间。Python 邮箱账号、服务器同步人物与 GPU 推理仍需自建。地图与模型是研究用示意，不能代替现场测量或实际安全导航。校园实景、短片和三维场景包含在下载包中，所有非代码素材的权利归原权利人。

原创代码采用 [MIT](LICENSE)。[第三方声明及非代码资源范围](THIRD_PARTY_NOTICES.md) · [引用信息](CITATION.cff)
