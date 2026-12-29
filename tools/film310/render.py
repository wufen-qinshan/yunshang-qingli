from pathlib import Path
import sys,json,subprocess,time,cv2,moderngl as gl,numpy as np
from PIL import Image
import imageio_ffmpeg as ff
cv2.setNumThreads(3)
root=Path(__file__).resolve().parents[2]
ctx=gl.create_standalone_context()
print(ctx.info['GL_RENDERER'],flush=True)
preview='--preview' in sys.argv
W,H=(960,540) if preview else (1920,1080)
vert="""#version 330
void main(){gl_Position=vec4(2.*float((gl_VertexID<<1)&2)-1.,2.*float(gl_VertexID&2)-1.,0.,1.);}"""
def prog(s):return ctx.program(vertex_shader=vert,fragment_shader=Path(s).read_text())
a=prog('light.frag')
b=prog('finish.frag')
points=ctx.program(vertex_shader=Path('field.vert').read_text(),fragment_shader="""#version 330
in vec3 col;
out vec4 rgb;
void main(){float f=1.-smoothstep(.12,.52,length(gl_PointCoord-.5));rgb=vec4(col*f,1.);}""")
plane=ctx.vertex_array(a,[])
finish=ctx.vertex_array(b,[])
def setu(p,**kw):
 for k,v in kw.items():
  if k in p:p[k].value=v
setu(a,resolution=(W,H),mark=0,nameTex=1,slogan=2,photo=3,edges=4)
setu(b,resolution=(W,H),scene=5,bloom=5)
def texture(n,mode):
 im=Image.open(n).convert(mode).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 tex=ctx.texture(im.size,len(mode),im.tobytes())
 tex.repeat_x=tex.repeat_y=False
 tex.build_mipmaps()
 tex.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
 return tex
static=[texture('relief.png','RGB'),texture('name.png','L'),texture('motto.png','L')]
photos={i:(texture('photo%d.jpg'%i,'RGB'),texture('edge%d.png'%i,'L')) for i in (0,5,9,11,12,13,14,16,17)}
src=ctx.texture((W,H),3,dtype='f2')
layer=ctx.framebuffer([src])
target=ctx.simple_framebuffer((W,H),components=3)
coords=[]
def line(p,q,c,step=1.3):
 k=max(1,int(np.linalg.norm(np.subtract(p,q))/step))
 arr=np.empty((k,4),'f')
 arr[:,:3]=np.linspace(p,q,k,endpoint=False)
 arr[:,3]=c
 coords.append(arr)
read=lambda n:json.loads((root/n).read_text('utf8'))
for place in read('places.json'):
 meta=read('projections150.json').get(place['id'])
 if not meta:continue
 geo=meta['geometry'];h=place['h']*1.78
 for poly in [geo['coordinates']] if geo['type']=='Polygon' else geo['coordinates']:
  for loop in poly:
   for (x,z),(X,Z) in zip(loop,loop[1:]):
    for y in np.arange(0,h,6):line([x,y,z],[X,y,Z],0,2.)
    for y in [0,h]:line([x,y,z],[X,y,Z],1)
    line([x,0,z],[x,h,z],1)
for name,road in read('roads77.json'):
 xy=[list(map(float,s.split(','))) for s in road.split()]
 for (x,z),(X,Z) in zip(xy,xy[1:]):
  line([x,1,z],[X,1,Z],2)
for i in range(0,1601,40):
 line([i,0,0],[i,0,1600],3,4)
 line([0,0,i],[1600,0,i],3,4)
for radius in [165,290,550]:
 for aa in np.linspace(0,2*np.pi,450,endpoint=False):
  def orbit(a):return [968+radius*np.cos(a),10+12*np.sin(2*a),858+radius*np.sin(a)]
  line(orbit(aa),orbit(aa+2*np.pi/450),4,1.4)
city=np.concatenate(coords)
city[:,:3]=(city[:,:3]-[968,0,858])/720
x,z=np.meshgrid(np.linspace(-2,2,905),np.linspace(-1.85,1.85,327))
mountain=np.c_[x.ravel(),x.ravel()*0,z.ravel(),x.ravel()*0]
x,y,z=np.meshgrid(np.arange(3)/3,np.arange(72)/72,np.arange(-450,400)/500)
tunnel=np.c_[x.ravel(),y.ravel(),z.ravel(),x.ravel()*0]
y,x=np.where(cv2.imread('relief.png')[:,:,0][::5,::5]>85)
badge=np.c_[x/384-.5,.5-y/384,x*0,np.random.default_rng(310).random(len(x))]
vaos=[ctx.vertex_array(points,[(ctx.buffer(v.astype('f').tobytes()),'4f','pos')]) for v in (city,mountain,tunnel,badge)]
# start, shader, plate, zoom A/B, focal point (UV)
cut=[
 (0,0),(4.34,1,0,2.52,1.78,.502,.46),(6.34,6,0,1.78,1.15,.502,.46),
 (8.34,2),(12.34,10),(16.34,9),(20.34,11),(22.34,7),
 (24.34,5,9,1.55,1.24,.51,.53),(26.34,4,5,1.62,1.32,.35,.47),
 (28.34,11),(30.34,6,14,1.04,1.28,.5,.51),(31.34,4,13,1.11,1.31,.51,.5),
 (32.34,1,16,1.64,1.34,.49,.55),(33.34,6,16,1.34,1.12,.5,.53),
 (34.34,2),(36.34,4,12,1.06,1.29,.5,.52),(37.34,4,14,1.18,1.63,.5,.5),
 (38.34,6,13,1.25,1.02,.5,.50),(40.34,9),
 (44.34,6,11,1.79,1.48,.53,.52),(45.34,4,5,1.09,1.23,.54,.5),
 (46.34,4,17,1.08,1.28,.5,.51),(48.34,12),(52.34,8),(60,0)]
def draw(t):
 i=max(j for j,s in enumerate(cut) if s[0]<=t)
 start,m,*rest=cut[i]
 u=(t-start)/(cut[i+1][0]-start)
 beat=((t-.34)*2)%1
 hit=np.exp(-(t-start)*13)*(.95 if t>=8 else .26)
 layer.use()
 ctx.disable(gl.BLEND)
 for j,tex in enumerate(static):tex.use(j)
 if rest:
  im,edges=photos[rest[0]]
  im.use(3);edges.use(4)
  setu(a,photoAspect=im.width/im.height,crop=tuple(rest[1:]))
 setu(a,T=t,mode=m,U=u,beat=beat,hit=hit)
 plane.render(vertices=3)
 if m>=9:
  ctx.enable(gl.BLEND|gl.PROGRAM_POINT_SIZE)
  ctx.blend_func=gl.ONE,gl.ONE
  setu(points,T=t,U=u,kind=m-9,H=H)
  vaos[m-9].render(gl.POINTS)
  ctx.disable(gl.BLEND)
 target.use()
 src.build_mipmaps(0,3);src.use(5)
 setu(b,T=t,amp=.24 if m in [4,5,6] else .93)
 finish.render(vertices=3)
 return np.frombuffer(target.read(components=3),np.uint8).reshape(H,W,3)[::-1,:,:].copy()
if preview:
 sheet=np.empty((180*6,320*4,3),'uint8')
 for i,t in enumerate([1.0,3.6,5.6,7.8,9.2,11.6,14.4,16.8,18.5,19.8,21.4,23.9,24.8,25.9,27.8,30.7,32.8,33.85,37.6,42,47.5,49.6,51.93,57]):
  rgb=draw(t)
  sheet[(i//4)*180:(i//4+1)*180,i%4*320:(i%4+1)*320]=cv2.resize(rgb,(320,180),interpolation=cv2.INTER_AREA)
 Image.fromarray(sheet).save('review.jpg',quality=95)
 sys.exit()
fps=30
cmd=[ff.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i','score.wav','-vcodec','libx264','-crf','16','-threads','8','-preset','veryfast','-pix_fmt','yuv420p','-g','60','-acodec','aac','-b:a','192k','-movflags','+faststart','light310.mp4']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
start=time.monotonic()
for i in range(fps*60):
 frame=draw(i/fps)
 if i in [305,555,763,1265,1710]:Image.fromarray(frame).save(f'frame{i}.jpg',quality=94)
 p.stdin.write(frame.tobytes())
 if i%180==0:print(i,round(time.monotonic()-start,1),flush=True)
p.stdin.close()
assert not p.wait()
