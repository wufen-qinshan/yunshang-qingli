"""V79: frozen SAM2.1 bi-temporal feature comparison, not a trained change detector."""
from pathlib import Path
import json,time
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from sam78_infer import load,CHECKPOINT,REVISION
ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'work/change79';DATA=WORK/'benchmark';OUT=WORK/'results'
DEV=['test_102_0512_0000','test_121_0768_0256']
TEST=['test_2_0000_0000','test_2_0000_0512','test_55_0256_0000','test_77_0512_0256','test_7_0256_0512']
@torch.inference_mode()
def scores(engine,a,b):
 if a.size!=b.size or max(a.size)>1024 or min(a.size)<32:raise ValueError('Pair must share size (32–1024 pixels); use co-registered imagery.')
 proc,model=engine
 t=time.perf_counter();torch.cuda.reset_peak_memory_stats()
 inputs=proc(images=[a.convert('RGB'),b.convert('RGB')],return_tensors='pt').to('cuda')
 embeds=model.get_image_embeddings(inputs['pixel_values'])
 w,h=a.size;maps=[]
 for e in embeds:
  n=F.normalize(e.float(),dim=1)
  diff=(1-(n[0]*n[1]).sum(0)).clamp(0,2)
  maps.append(F.interpolate(diff[None,None],(h,w),mode='bilinear',align_corners=False)[0,0])
 # Fixed equally weighted fusion across three feature scales.
 feat=torch.stack(maps).mean(0).cpu().numpy()
 rgb=np.abs(np.asarray(a.convert('RGB'),dtype=np.float32)-np.asarray(b.convert('RGB'),dtype=np.float32)).mean(2)/255
 rgb=F.avg_pool2d(torch.from_numpy(rgb)[None,None],5,1,2,count_include_pad=False)[0,0].numpy()
 torch.cuda.synchronize()
 return {'sam':feat,'rgb':rgb},{'seconds':round(time.perf_counter()-t,3),'peak_mib':round(torch.cuda.max_memory_allocated()/1048576,1),'feature_shapes':[list(e.shape) for e in embeds]}
def counts(mask,truth):
 m=mask.astype(bool);g=truth.astype(bool)
 return [int((m&g).sum()),int((m&~g).sum()),int((~m&g).sum()),int((~m&~g).sum())]
def metrics(c):
 tp,fp,fn,tn=map(int,c)
 div=lambda a,b:round(a/b,6) if b else None
 return dict(tp=tp,fp=fp,fn=fn,tn=tn,precision=div(tp,tp+fp),recall=div(tp,tp+fn),iou=div(tp,tp+fp+fn),f1=div(2*tp,2*tp+fp+fn))
def mask(score,threshold):return (score>=threshold).astype(np.uint8)
def overlay(im,m):
 a=np.asarray(im.convert('RGB')).copy();a[m>0]=(a[m>0]*.35+np.array([255,84,61])*.65).astype(np.uint8);return Image.fromarray(a)
def load_pair(n):
 a,b,g=[Image.open(DATA/k/(n+'.png')).copy() for k in ['A','B','label']]
 return a,b,np.asarray(g.convert('L'))>127
def save_case(n,a,b,truth,sc,stats,thresholds):
 d=OUT/n;d.mkdir(parents=True,exist_ok=True)
 data={}
 for k,s in sc.items():
  m=mask(s,thresholds[k]);np.save(d/(k+'-score.npy'),s)
  Image.fromarray(m*255).save(d/(k+'-mask.png'));overlay(b,m).save(d/(k+'-overlay.jpg'),quality=94)
  data[k]=dict(metrics=metrics(counts(m,truth)),foreground_pixels=int(m.sum()),estimated_area_m2=round(int(m.sum())*.25,2),threshold=thresholds[k])
 return {'id':n,'split':'development' if n in DEV else 'held-out','width':a.width,'height':a.height,'truth_pixels':int(truth.sum()),**stats,'methods':data}
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 engine=load();cache={}
 for n in DEV+TEST:
  a,b,g=load_pair(n);sc,st=scores(engine,a,b);cache[n]=(a,b,g,sc,st);print('SCORES',n,st,flush=True)
 thresholds={}
 for k in ['sam','rgb']:
  flat=np.concatenate([cache[n][3][k].ravel() for n in DEV])
  candidates=np.unique(np.quantile(flat,np.linspace(.02,.995,120)))
  ranked=[]
  for t in candidates:
   c=np.sum([counts(mask(cache[n][3][k],t),cache[n][2]) for n in DEV],axis=0);ranked.append((metrics(c)['f1'] or 0,float(t)))
  thresholds[k]=max(ranked)[1]
 records=[save_case(n,*cache[n],thresholds) for n in DEV+TEST]
 agg={k:metrics(np.sum([[r['methods'][k]['metrics'][v] for v in ['tp','fp','fn','tn']] for r in records if r['split']=='held-out'],axis=0)) for k in thresholds}
 report={'model':'facebook/sam2.1-hiera-tiny frozen encoder, cosine distance (not supervised change detector)','revision':REVISION,'checkpoint_sha256':CHECKPOINT,'device':torch.cuda.get_device_name(0),'dataset':'LEVIR-CD academic local benchmark; approximate 0.5m pixels; no verified geographic geotransform for cropped PNG','threshold_policy':'Threshold selected on two development patches only; fixed for five separately grouped held-out patches. Small illustrative set, not full benchmark.','thresholds':thresholds,'held_out':agg,'cases':records}
 (OUT/'report.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print('REPORT',json.dumps({'thresholds':thresholds,'held_out':agg}),flush=True)
if __name__=='__main__':main()
