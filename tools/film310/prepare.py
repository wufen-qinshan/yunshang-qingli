from pathlib import Path
import sys,json,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.io import wavfile
root=Path(__file__).resolve().parents[2]
src=Path('input')
cv2.setNumThreads(5)
def emblem(n):
 im=cv2.imread(f'input/mark{n}.png',-1)
 return (np.clip((245.-im[:,:,1])/175.,0,1)*(im[:,:,3] if im.shape[2]>3 else 255)).astype('uint8')
mark=emblem(8)
yy,xx=np.nonzero(mark>60)
mark=mark[min(yy):max(yy)+1,min(xx):max(xx)+1]
mark=cv2.resize(mark,(1660,1660),interpolation=cv2.INTER_AREA)
ink=cv2.copyMakeBorder(mark,130,130,130,130,cv2.BORDER_CONSTANT)/244.
d=cv2.distanceTransform((ink>.45).astype('uint8'),cv2.DIST_L2,5)
bevel=cv2.GaussianBlur(np.minimum(d/6,1).astype('f'),(0,0),1.25)
dx,dy=[np.clip(126+125*cv2.Sobel(bevel,-1,*axis),0,255) for axis in [(1,0),(0,1)]]
cv2.imwrite('relief.png',np.dstack([248*ink,dy,dx]).clip(0,255).astype('uint8'))
word=emblem(9)[90:214,232:704]
yy,xx=np.nonzero(word>60)
word=word[min(yy):max(yy)+1,min(xx):max(xx)+1]
cv2.imwrite('name.png',word)
im=Image.new("L",(1800,200))
draw=ImageDraw.Draw(im)
for i,c in enumerate("崇德明理博雅精工"):
 draw.text((138+i*204+(96 if i>3 else 0),96),c,fill=255,font=ImageFont.truetype('input/title.ttc',124),anchor='mm')
im.save("motto.png")
# Resample originals with separate high-frequency contour textures
for i in [0,5,9,11,12,13,14,16,17]:
 im=cv2.imdecode(np.fromfile(str(src/f'school{i}.jpg'),np.uint8),1)
 h,w=im.shape[:2];sh=min(1,3200/w)
 im=cv2.resize(im,(round(w*sh),round(h*sh)),interpolation=cv2.INTER_AREA)
 y=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
 y=cv2.GaussianBlur(y,(5,5),1.3)
 ed=cv2.Canny(y,32,88)
 ed=cv2.GaussianBlur(cv2.dilate(ed,np.ones((2,2),np.uint8)),(3,3),.68)
 cv2.imwrite(f'photo{i}.jpg',im,[1,97])
 cv2.imwrite(f'edge{i}.png',ed)
# Crossfade on the downbeat to extend the lift, then close on the last piano notes.
f,data=wavfile.read(Path('input/music.wav'))
def splice(a,b):
 k=int(f*.04);m=np.linspace(0,1,k)[:,None]
 return np.concatenate((a[:-k],np.rint(a[-k:]*(1-m)+b[:k]*m).astype(a.dtype),b[k:]))
cut=lambda s:int(round(f*s))
a=splice(data[:cut(36.34)],data[cut(24.30):])
a=splice(a[:cut(56.34)],data[cut(48.30):])
a=a[:60*f].astype('f')
a[-cut(1.35):]*=np.linspace(1,0,cut(1.35))[:,None]
wavfile.write('score.wav',f,(a*min(1.08,31400/abs(a).max())).astype(np.int16))
print('prepared',a.shape)
