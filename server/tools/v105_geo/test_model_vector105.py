"""Actual GPU model→positive GIS patch integration test. Geographic grid is synthetic only."""
from pathlib import Path
import sys,tempfile,json,uuid
sys.path.insert(0,str(Path(__file__).parent))
import geo105 as G
from adapt79 import load,predict
from change79 import TEST,load_pair
from test_geo105 import encode
from rasterio.transform import from_origin
from shapely.geometry import shape
import numpy as np
import torch

def main():
 name=TEST[0];a,b,truth=load_pair(name);a=np.asarray(a.convert('RGB')).transpose(2,0,1);b=np.asarray(b.convert('RGB')).transpose(2,0,1)
 tf=from_origin(535000,4059000,0.5,0.5);ab=encode(a,tf,nodata=None);bb=encode(b,tf,nodata=None);d=G.WORK/'model-vector-test'/uuid.uuid4().hex[:24];engine=load()
 try:
  report=G.run_pair(d,ab,bb,{'threshold':.5,'min_pixels':4},lambda x,y:predict(engine,x,y),fixture=True)
 finally:
  del engine;torch.cuda.empty_cache()
 # Both original crops are authentic LEVIR academic imagery, but there is NO genuine geographic transform.
 # This deliberately assigned grid only exercises the GIS mechanics; never publish or import as actual observations.
 report['source_kind']='benchmark_pixels_synthetic_grid';report['geo_link_eligible']=False;report['input_kind']='academic benchmark pixels + artificial spatial grid, local software integration test only, NOT geographically located';report['benchmark_case']=name;G.write_json(d/'report.json',report);G.create_zip(d/'results.zip',[x for x in d.iterdir() if x.is_file() and x.name!='results.zip'])
 with G.rio.open(d/'change-mask.tif') as ds:
  values=ds.read(1);assert ds.crs.to_epsg()==32647 and ds.nodata==255;assert report['patches']['retained_changed_pixels']==int((values==1).sum());assert report['patches']['retained_changed_area_m2']==int((values==1).sum())*.25
 fc=json.loads((d/'patches.geojson').read_text(encoding='utf8'));assert report['patches']['retained_patches']>0;assert len(fc['features'])==report['patches']['retained_patches'];assert all(shape(x['geometry']).is_valid for x in fc['features']);assert abs(sum(x['properties']['area_m2'] for x in fc['features'])-report['patches']['retained_changed_area_m2'])<1e-6
 print(json.dumps({'case':name,'scope':'real model and image pixels; artificial spatial grid only','job':str(d),'inference':report['inference'],'patches':report['patches']},ensure_ascii=False))
if __name__=='__main__':main()

