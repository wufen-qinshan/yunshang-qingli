"""Read-only metric comparison. The 250 px review board spans 130 plan units."""
import asyncio,json,zipfile
from contextlib import closing
from aiohttp import web
from shapely import wkt
from shapely.geometry import box,mapping,shape
from shapely.ops import unary_union,polylabel,transform
from twin105 import E0,N0,DX,DY,grid,xy_transform,geog

def footprints(data):
    roofs={}
    for key,b in data['buildings'].items():
        cx,cy=b['center']
        def xy(i,j):
            return E0+(cx+(i-125)*.52)*DX,N0-(cy+(j-125)*.52)*DY
        roofs[key]=unary_union([box(*xy(a,b0),*xy(c,d)) for a,b0,c,d in b['rects']])
    for key,item in data.get('models',{}).items():
        if key not in roofs:
            roofs[key]=transform(xy_transform(lambda x,y:(E0+x*DX,N0-y*DY)),shape(item['geometry']))
    return roofs

def compare(g,roof):
    inter=g.intersection(roof).area
    return dict(overlap=round(inter,3),coverage=round(100*inter/roof.area,2),
                share=round(100*inter/g.area,2),iou=round(inter/(g.area+roof.area-inter),4),
                gap=round(g.distance(roof),2),relation='overlap' if inter>0 else 'touch' if g.intersects(roof) else 'apart')

def project(g):
    return mapping(transform(xy_transform(grid),g))

def report(reg,data):
    roofs=footprints(data)
    answer=[]
    for key,g in roofs.items():
        main=max(g.geoms,key=lambda part:part.area) if g.geom_type=='MultiPolygon' else g
        p=polylabel(main,tolerance=.25)
        if not main.contains(p):p=main.representative_point()
        source='trace' if key in data['buildings'] else 'model'
        answer.append(dict(id=key,source=source,name=(data['buildings'] if source=='trace' else data['models'])[key]['name'],area=round(g.area,2),
            point=grid(p.x,p.y),geo=mapping(transform(xy_transform(geog),g)),plan=project(g)))
    with closing(reg.connect()) as db:
        records=db.execute("SELECT id,label,kind,state,revision,geom FROM evidence ORDER BY created DESC,id LIMIT 501").fetchall()
    items=[]
    for record in records[:500]:
        row=dict(record)
        g=wkt.loads(row.pop('geom'))
        scores={k:compare(g,r) for k,r in roofs.items()}
        best=max(scores,key=lambda k:(scores[k]['overlap'],-scores[k]['gap']))
        items.append(dict(**row,area=round(g.area,2),scores=scores,best=best,
                          plan=project(g.simplify(.24,preserve_topology=True))))
    return dict(roofs=answer,items=items,truncated=len(records)>500,crs='EPSG:4543')

def register_audit(app,reg,bundle):
    with zipfile.ZipFile(bundle) as z:
        data=json.loads(z.read('scene105-data.json'))
        data['models']=json.loads(z.read('projections150.json'))
    gate=asyncio.Semaphore(1)
    async def get(request):
        async with gate:
            payload=await asyncio.to_thread(lambda:json.dumps(report(reg,data),ensure_ascii=False,separators=(',',':')))
        return web.Response(text=payload,content_type='application/json',headers={'Cache-Control':'no-store'})
    app.router.add_get('/twin105/api/roof-audit',get)
