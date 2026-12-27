"""Local V78 SAM2.1 Tiny inference, official pinned safetensors, no remote image requests.
Run with work/geoai78/.venv/Scripts/python.exe after installing torch & transformers.
"""
from pathlib import Path
import json,time,hashlib,os,sys
from PIL import Image
import numpy as np
import torch
from transformers import Sam2Model,Sam2Processor
ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'work/geoai78';MODEL=WORK/'sam2.1-hiera-tiny';OUT=WORK/'predictions'
CHECKPOINT='48c14467e5cf9e51870511feb72c89688e82dd74523142c0538b663e193ac2a7'
REVISION='de431c4043854a71d8101e17995dfe596bf101a5'
CASES=[
 dict(id='library-roof',tile='library',label='图书馆主楼高屋面',crop=[3147,2730,4171,3754],box=[306,356,740,697],points=[[485,420],[515,515],[665,645],[294,337],[753,720]],labels=[1,1,1,0,0],reference=[[328,366],[730,375],[724,689],[316,669]]),
 dict(id='residence-roof',tile='residence',label='书院C形屋面',crop=[4897,1937,5921,2961],box=[376,325,658,696],points=[[520,390],[421,510],[510,640],[550,500],[371,510]],labels=[1,1,1,0,0],reference=[[399,335],[651,343],[648,438],[470,433],[456,590],[643,594],[638,688],[383,679]]),
 dict(id='sports-roof',tile='sports',label='体育馆椭圆形屋面',crop=[4912,3309,5936,4333],box=[310,258,753,786],points=[[530,510],[540,340],[540,730],[297,550],[774,650]],labels=[1,1,1,0,0],reference=None),
]
def load():
 assert hashlib.sha256((MODEL/'model.safetensors').read_bytes()).hexdigest()==CHECKPOINT,'unexpected checkpoint hash'
 assert torch.cuda.is_available(),'CUDA unavailable; no fake inference'
 start=time.perf_counter()
 processor=Sam2Processor.from_pretrained(str(MODEL),local_files_only=True)
 model=Sam2Model.from_pretrained(str(MODEL),local_files_only=True,use_safetensors=True).eval().to('cuda')
 torch.cuda.synchronize()
 print('PASS actual GPU model load',torch.cuda.get_device_name(0),torch.__version__,'seconds',round(time.perf_counter()-start,3),flush=True)
 return processor,model
@torch.inference_mode()
def predict(processor,model,image,box,points,labels):
 prompts={}
 if box is not None:prompts['input_boxes']=[[box]]
 if points:prompts.update(input_points=[[points]],input_labels=[[labels]])
 inputs=processor(images=image,return_tensors='pt',**prompts).to('cuda')
 torch.cuda.reset_peak_memory_stats();torch.cuda.synchronize();t=time.perf_counter()
 # Float32 baseline preserves reproducibility on the laptop; model is tiny.
 outputs=model(**inputs,multimask_output=True)
 masks=processor.post_process_masks(outputs.pred_masks.detach().cpu(),inputs['original_sizes'].detach().cpu())
 probs=outputs.iou_scores.detach().cpu().numpy().reshape(-1)
 a=np.asarray(masks[0],dtype=bool).reshape(-1,image.height,image.width)
 assert len(a)==len(probs) and len(a)>0
 best=int(np.argmax(probs));mask=a[best].astype(np.uint8)
 torch.cuda.synchronize()
 return mask,dict(seconds=round(time.perf_counter()-t,3),predicted_iou_scores=[round(float(x),6) for x in probs],selected=best,peak_gpu_allocated_mib=round(torch.cuda.max_memory_allocated()/1048576,1))
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 processor,model=load()
 results=[]
 for c in CASES:
  im=Image.open(WORK/'tiles'/(c['tile']+'.png')).convert('RGB')
  mask,stats=predict(processor,model,im,c['box'],c['points'],c['labels'])
  assert 0<int(mask.sum())<mask.size,'empty or full mask'
  Image.fromarray(mask*255,'L').save(OUT/(c['id']+'.png'))
  r={**c,**stats,'foreground_pixels':int(mask.sum()),'dimensions':list(im.size),'checkpoint_sha256':CHECKPOINT,'model':'facebook/sam2.1-hiera-tiny','revision':REVISION,'device':torch.cuda.get_device_name(0)}
  results.append(r);print('PASS mask',json.dumps(r,ensure_ascii=True),flush=True)
 (OUT/'inference.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
if __name__=='__main__':main()
