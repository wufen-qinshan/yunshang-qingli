"""Pinned public AdaptFormer weights, explicit local import and strict safetensors loading."""
from pathlib import Path
import sys,json,hashlib,time
import numpy as np
from PIL import Image
import torch
import torch.nn.functional as F
from safetensors.torch import load_file
from change79 import WORK,OUT,DEV,TEST,load_pair,metrics,counts,overlay
MODEL=WORK/'adaptformer'
REV='240df917623a3563431709a4cd621d9f739c8789'
SHA='32a543900a391fcb9b974956cfc96811261f7c6ad4b6393e6907910d99b42e04'
FILES={'configuration_adaptformer.py':'d4517eac0abf0f446ce5c8c35559a44b502f841854192225059ac8308ceb5939','modeling_adaptformer.py':'707339e4f4d4803aec618173d2cba08dc469072d6fb303014cfd84e82e2632d0','config.json':'be9aea13a17b2f572b3973c16e9c1929f8abf9eeb9634a5d48fbb2b4aade9fef','model.safetensors':SHA}
def load():
 for p,h in FILES.items():assert hashlib.sha256((MODEL/p).read_bytes()).hexdigest()==h,p
 sys.path.insert(0,str(MODEL.parent))
 from adaptformer.configuration_adaptformer import AdaptFormerConfig
 from adaptformer.modeling_adaptformer import AdaptFormerForChangeDetection
 cfg=AdaptFormerConfig.from_pretrained(str(MODEL),local_files_only=True)
 m=AdaptFormerForChangeDetection(cfg)
 sd=load_file(str(MODEL/'model.safetensors'),device='cpu')
 m.load_state_dict(sd,strict=True)
 assert torch.cuda.is_available()
 return m.eval().to('cuda')
def prep(im):
 a=np.asarray(im.convert('RGB').resize((256,256),Image.Resampling.BICUBIC),dtype=np.float32)/255
 a=(a-np.array([.485,.456,.406],dtype=np.float32))/np.array([.229,.224,.225],dtype=np.float32)
 return torch.from_numpy(a).permute(2,0,1).unsqueeze(0).to('cuda')
@torch.inference_mode()
def predict(m,a,b):
 if a.size!=b.size or min(a.size)<32 or max(a.size)>1024:raise ValueError('Co-registered pair must share size, 32–1024 pixels.')
 torch.cuda.reset_peak_memory_stats();torch.cuda.synchronize();t=time.perf_counter()
 # Inference at official preprocessor 256px; tile large images rather than downsample them.
 w,h=a.size;score=np.zeros((h,w),np.float32);weight=np.zeros_like(score)
 xs=list(range(0,max(w-256,0)+1,192));ys=list(range(0,max(h-256,0)+1,192))
 if xs[-1]!=max(w-256,0):xs.append(max(w-256,0))
 if ys[-1]!=max(h-256,0):ys.append(max(h-256,0))
 for y in ys:
  for x in xs:
   box=(x,y,min(w,x+256),min(h,y+256));aa,bb=a.crop(box),b.crop(box)
   logit=m(pixel_valuesA=prep(aa),pixel_valuesB=prep(bb)).logits
   prob=F.interpolate(logit,size=(aa.height,aa.width),mode='bilinear',align_corners=False).softmax(1)[0,1].cpu().numpy()
   score[y:box[3],x:box[2]]+=prob;weight[y:box[3],x:box[2]]+=1
 torch.cuda.synchronize()
 assert np.all(weight>0)
 return score/weight,{'seconds':round(time.perf_counter()-t,3),'peak_mib':round(torch.cuda.max_memory_allocated()/1048576,1),'tiles':len(xs)*len(ys)}
def main():
 report=json.loads((OUT/'report.json').read_text(encoding='utf8'))
 m=load();print('Strict local AdaptFormer model loaded',sum(p.numel() for p in m.parameters()),flush=True)
 for r in report['cases']:
  n=r['id'];a,b,g=load_pair(n);s,st=predict(m,a,b);mask=(s>=.5).astype(np.uint8);d=OUT/n
  np.save(d/'adapt-score.npy',s);Image.fromarray(mask*255).save(d/'adapt-mask.png');overlay(b,mask).save(d/'adapt-overlay.jpg',quality=94)
  r['methods']['adapt']={'metrics':metrics(counts(mask,g)),'foreground_pixels':int(mask.sum()),'estimated_area_m2':round(int(mask.sum())*.25,2),'threshold':.5,**st}
  print(n,r['methods']['adapt'],flush=True)
 report['thresholds']['adapt']=.5
 report['held_out']['adapt']=metrics(np.sum([[r['methods']['adapt']['metrics'][v] for v in ['tp','fp','fn','tn']] for r in report['cases'] if r['split']=='held-out'],axis=0))
 report['dedicated_model']={'id':'deepang/adaptformer-LEVIR-CD','revision':REV,'sha256':SHA,'description':'Published AdaptFormer change detector trained on LEVIR-CD; official model fixed probability threshold .5, five selected standard test tiles; not independent geographic validation.','parameters':sum(p.numel() for p in m.parameters())}
 (OUT/'report.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print('ADAPT HELD OUT',report['held_out']['adapt'],flush=True)
if __name__=='__main__':main()
