from pathlib import Path
import sys,tempfile,unittest,json,zipfile
sys.path.insert(0,str(Path(__file__).parent))
import geo105 as G
import numpy as np
from rasterio.io import MemoryFile
from rasterio.transform import from_origin
from rasterio.warp import calculate_default_transform,reproject
from rasterio.crs import CRS
from rasterio.enums import Resampling
from shapely.geometry import shape
from PIL import Image

def encode(a,transform,crs='EPSG:32647',nodata=0):
 with MemoryFile() as mem:
  with mem.open(driver='GTiff',width=a.shape[2],height=a.shape[1],count=a.shape[0],dtype=a.dtype,crs=crs,transform=transform,nodata=nodata) as ds:ds.write(a)
  return mem.read()

class Geo105Test(unittest.TestCase):
 def test_offset_and_nodata(self):
  a,b=G.fixture_pair(); aa,bb,valid,crs,t,r=G.align(a,b)
  self.assertFalse(r['grid_was_identical']);self.assertEqual(valid.sum(),248*250);self.assertEqual(r['pixel_area_m2'],1.)
  stable=valid.copy();stable[110:164,90:172]=False;np.testing.assert_array_equal(aa[:,stable],bb[:,stable]);self.assertTrue(np.any(aa[:,110:164,90:172]!=bb[:,110:164,90:172]))
  self.assertEqual(r['a']['crs'],'EPSG:32647');self.assertEqual(r['b']['affine'][2]-r['a']['affine'][2],8.)
 def test_different_crs_reprojection(self):
  a=np.repeat(np.full((1,128,128),144,np.uint8),3,axis=0);t=from_origin(535000,4059000,2,2);ca=CRS.from_epsg(32647);cb=CRS.from_epsg(4326);bounds=G.rio.transform.array_bounds(128,128,t);tb,w,h=calculate_default_transform(ca,cb,128,128,*bounds)
  b=np.zeros((3,h,w),np.uint8)
  for i in range(3):reproject(a[i],b[i],src_transform=t,src_crs=ca,dst_transform=tb,dst_crs=cb,src_nodata=0,dst_nodata=0,resampling=Resampling.nearest)
  aa,bb,v,_,_,r=G.align(encode(a,t,ca),encode(b,tb,cb),resampling='nearest')
  self.assertFalse(r['grid_was_identical']);self.assertGreater(r['overlap_fraction_of_target_grid'],.97);self.assertEqual(r['b']['crs'],'EPSG:4326');np.testing.assert_array_equal(aa[:,v],bb[:,v]);self.assertEqual(r['pixel_area_m2'],4.)
 def test_invalid_crs_metadata_and_nonoverlap(self):
  a=np.ones((3,64,64),np.uint8); t=from_origin(535000,4059000,1,1);good=encode(a,t)
  broken=encode(a,t,None);wrong=encode(a,from_origin(98,37,.0001,.0001),'EPSG:4326');remote=encode(a,from_origin(600000,4059000,1,1))
  with self.assertRaisesRegex(ValueError,'embedded CRS'):G.align(broken,good)
  with self.assertRaisesRegex(ValueError,'projected metre'):G.align(wrong,good)
  with self.assertRaisesRegex(ValueError,'overlap'):G.align(good,remote)
  with self.assertRaisesRegex(ValueError,'resampling|Resampling'):G.align(good,good,resampling='cubic')
 def test_patch_vector_exact_holes_and_filter(self):
  m=np.zeros((64,64),np.float32);v=np.ones(m.shape,bool);m[3:9,3:9]=.9;m[5:7,5:7]=0;m[13:17,13:17]=.7;m[40,40]=1;m[21:26,20:25]=.8;v[21:26,20:25]=False
  retained,fc,rows,s=G.vectorize(m,v,.5,4,from_origin(535000,4059000,2,2),CRS.from_epsg(32647))
  self.assertEqual(s['detected_patches'],3);self.assertEqual(s['retained_patches'],2);self.assertEqual(s['raw_changed_pixels'],49);self.assertEqual(s['retained_changed_pixels'],48);self.assertEqual(s['retained_changed_area_m2'],192);self.assertEqual(sum(x['pixels'] for x in rows),retained.sum());self.assertEqual(sum(x['area_m2'] for x in rows),192)
  self.assertTrue(all(shape(x['geometry']).is_valid for x in fc['features']));self.assertTrue(any(len(x['geometry']['coordinates'])>1 for x in fc['features']));self.assertTrue(all(90<x['geometry']['coordinates'][0][0][0]<110 for x in fc['features']))
 def test_export_pixel_area_metadata_mask_and_csv(self):
  # Mock score grid only for deterministic software verification, never service model output.
  a,b=G.fixture_pair();base=G.WORK/'test-fixtures';base.mkdir(exist_ok=True)
  with tempfile.TemporaryDirectory(dir=base) as td:
   path=Path(td)/'fixture';score=np.zeros((256,256),np.float32);score[40:70,70:100]=.9
   report=G.run_pair(path,a,b,{'threshold':.5,'min_pixels':4},lambda *_:(score,{'seconds':0,'tiles':1}),fixture=True)
   with G.rio.open(path/'change-mask.tif') as ds:
    mask=ds.read(1);self.assertEqual(ds.crs.to_epsg(),32647);self.assertEqual(ds.nodata,255);self.assertEqual((mask==255).sum(),3536);self.assertEqual((mask==1).sum(),900)
    self.assertEqual((mask==1).sum()*G.determinant(ds.transform),report['patches']['retained_changed_area_m2'])
   with G.rio.open(path/'probability.tif') as ds:self.assertEqual(ds.nodata,-9999);self.assertEqual((ds.read(1)==-9999).sum(),3536)
   self.assertTrue((path/'patches.csv').read_text(encoding='utf-8-sig').startswith('patch_id,pixels'))
   with zipfile.ZipFile(path/'results.zip') as z:self.assertIsNone(z.testzip());self.assertIn('report.json',z.namelist())
   for rec in report['outputs']:self.assertEqual(rec['sha256'],G.digest((path/rec['file']).read_bytes()))
if __name__=='__main__':unittest.main(verbosity=2)
