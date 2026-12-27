"""Read the existing GeoTIFF metadata, invert CGCS2000 GK CM 102E (EPSG:4543).
No source pixels, coordinates of individual people or raw image are exported.
"""
from math import *
from pathlib import Path
from PIL import Image
import json
ROOT=Path(__file__).resolve().parents[1]
A=6378137.0;F=1/298.257222101;E2=F*(2-F);EP2=E2/(1-E2);CM=radians(102)
def meridian(phi):
 return A*((1-E2/4-3*E2**2/64-5*E2**3/256)*phi-(3*E2/8+3*E2**2/32+45*E2**3/1024)*sin(2*phi)+(15*E2**2/256+45*E2**3/1024)*sin(4*phi)-35*E2**3/3072*sin(6*phi))
def inverse(e,n):
 mu=n/(A*(1-E2/4-3*E2**2/64-5*E2**3/256))
 f=(1-sqrt(1-E2))/(1+sqrt(1-E2))
 p=mu+(3*f/2-27*f**3/32)*sin(2*mu)+(21*f**2/16-55*f**4/32)*sin(4*mu)+151*f**3/96*sin(6*mu)+1097*f**4/512*sin(8*mu)
 N=A/sqrt(1-E2*sin(p)**2);R=A*(1-E2)/(1-E2*sin(p)**2)**1.5;T=tan(p)**2;C=EP2*cos(p)**2;D=(e-500000)/N
 lat=p-(N*tan(p)/R)*(D**2/2-(5+3*T+10*C-4*C*C-9*EP2)*D**4/24+(61+90*T+298*C+45*T*T-252*EP2-3*C*C)*D**6/720)
 lon=CM+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*EP2+24*T*T)*D**5/120)/cos(p)
 return degrees(lat),degrees(lon)
def forward(lat,lon):
 p,l=radians(lat),radians(lon); N=A/sqrt(1-E2*sin(p)**2);T=tan(p)**2;C=EP2*cos(p)**2;d=(l-CM)*cos(p)
 return 500000+N*(d+(1-T+C)*d**3/6+(5-18*T+T*T+72*C-58*EP2)*d**5/120),meridian(p)+N*tan(p)*(d*d/2+(5-T+9*C+4*C*C)*d**4/24+(61-58*T+T*T+600*C-330*EP2)*d**6/720)
def main():
 with Image.open(ROOT/'model/source.tif') as im:
  tags=im.tag_v2;keys=tags[34735];epsg=next(keys[i+3] for i in range(4,len(keys),4) if keys[i]==3072)
  assert epsg==4543 and tags[33922][:3]==(0.0,0.0,0.0),epsg
  w,h=im.size;dx,dy,_=tags[33550];_,_,_,e0,n0,_=tags[33922]
 e=e0+w*dx/2;n=n0-h*dy/2
 lat,lon=inverse(e,n);lat2,lon2=inverse(e,n+100)
 bearing=degrees(atan2(sin(radians(lon2-lon))*cos(radians(lat2)),cos(radians(lat))*sin(radians(lat2))-sin(radians(lat))*cos(radians(lat2))*cos(radians(lon2-lon))))
 er,nr=forward(lat,lon);err=hypot(er-e,nr-n)
 assert 36<lat<37 and 101<lon<103 and err<.01,(lat,lon,err)
 out=dict(epsg=epsg,pixelMetres=round(dx,3),raster=[w,h],latitude=round(lat,7),longitude=round(lon,7),gridNorthAzimuth=round(bearing,6),inverseForwardResidualM=round(err,7),timeZoneHours=8)
 folder=ROOT/'live/v75';folder.mkdir(parents=True,exist_ok=True)
 (folder/'geo75.js').write_text('export const geo75=Object.freeze('+json.dumps(out,separators=(',',':'))+');\n',encoding='utf8')
 (ROOT/'work/geo75.json').write_text(json.dumps(out,indent=2),encoding='utf8')
 print(json.dumps(out))
if __name__=='__main__':main()
