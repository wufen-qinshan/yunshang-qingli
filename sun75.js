// Approximate NOAA solar position based on the existing campus GeoTIFF.
// Geometric elevation; no refraction, local mountain horizon or real weather.
import {geo75} from './geo75.js'
const rad=Math.PI/180,deg=180/Math.PI,wrap=(x,m)=>(x%m+m)%m
export function solar75(date=new Date(),geo=geo75){
 const local=new Date(date.getTime()+geo.timeZoneHours*3600000),year=local.getUTCFullYear()
 const doy=1+(Date.UTC(year,local.getUTCMonth(),local.getUTCDate())-Date.UTC(year,0,1))/86400000
 const mins=local.getUTCHours()*60+local.getUTCMinutes()+local.getUTCSeconds()/60
 const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000
 const g=2*Math.PI/days*(doy-1+(mins/60-12)/24)
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g))
 const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
 const hour=(wrap(mins+eq+4*geo.longitude-60*geo.timeZoneHours,1440)/4-180)*rad
 const lat=geo.latitude*rad
 const east=-Math.cos(dec)*Math.sin(hour)
 const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(hour)
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour)
 const elevation=Math.asin(Math.max(-1,Math.min(1,up)))*deg,azimuth=wrap(Math.atan2(east,north)*deg,360)
 const az=(azimuth-geo.gridNorthAzimuth)*rad,alt=elevation*rad
 const mode=elevation>=6?'day':elevation>=-6?(hour<0?'dawn':'sunset'):'night'
 return {elevation,azimuth,mode,solarNoonMinutes:720-eq-4*geo.longitude+60*geo.timeZoneHours,direction:[Math.cos(alt)*Math.sin(az),Math.sin(alt),-Math.cos(alt)*Math.cos(az)],local:local.toISOString().slice(0,16).replace('T',' ')}
}
