# 光迹影像工程

公开站点直接使用已经编码的四份视频。下列步骤供制作新版本，需在本目录执行。运行 publish.py 会替换仓库根目录的四份发行文件。

- 使用 Python、NumPy、SciPy、Pillow、opencv-python、ModernGL、imageio-ffmpeg 及支持 OpenGL 3.3 的显卡。
- 自行准备可用素材放在 input/。校门、暮色、穹顶、学术中心、阅览室、书廊、书架、体育馆、灯火分别对应 school0.jpg、school5.jpg、school9.jpg、school11.jpg、school12.jpg、school13.jpg、school14.jpg、school16.jpg、school17.jpg。校徽 mark8.png、校名组合 mark9.png 分别按 401×388、760×310 的原始排版取样。title.ttc 用于排版中文校训。
- input/music.wav 采用 48 kHz、16 位双声道、60 秒。原剪辑根据本次原创配乐的起音、乐段和鼓点定时，换音乐需调整 prepare.py 的拼接位置和 render.py 中的镜头表。换歌后同步调整根目录 cuts310.json、portal151.js 和选章测试。
- 依次运行 `python prepare.py`、`python render.py --preview`。查看 review.jpg 后运行 `python render.py` 编码本地 1080p 母版。需要发布时再运行 `python publish.py`。原始素材和生成式音频工程未随源码公开，无法只靠仓库逐字节重建成片。
- 顶点着色器 field.vert 读取模型的轮廓和道路，生成艺术化线框。高度做了视觉拉伸。山脊和校徽粒子由程序生成，不代表遥感点云或测绘成果。片中实景为照片运镜。
