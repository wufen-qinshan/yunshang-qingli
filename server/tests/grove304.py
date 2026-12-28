"""Check the tree layout and all render budgets in an isolated browser context."""
import os
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Static, directory=str(root))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None)
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/public-info.html')
            result = page.evaluate("""async () => {
                const T = await import('./vendor/three.module.js')
                const {grove} = await import('./grove.js')
                const {planted} = await import('./tree-anchors.js')
                const {clear} = await import('./clearance63.js')
                const violations = planted.filter(([x,y])=>!clear(x,y,.9))
                const budgets = []
                for (const overview of [false,true]) {
                    const scene=new T.Scene()
                    const update=grove(scene,new T.Group(),null,{shadowMap:{}},overview)
                    for (const level of overview?[0]:[0,1,2]) {
                        let peak=0,triangles=0
                        for (const [x,y] of [[945,1460],[958,1219],[958,1143],[942,990],[1431,714]]) {
                            for (const season of [0,1,2,3,0]) {
                                update(x,y,level,season,1)
                                const meshes=scene.children.filter(m=>m.visible)
                                for (const m of meshes) {
                                    if(m.count>m.instanceMatrix.count || !Number.isFinite(m.boundingSphere.radius))
                                        throw Error('Invalid instances '+m.name)
                                }
                                const count=term=>meshes.filter(m=>m.name.endsWith(term)).reduce((a,m)=>a+m.count,0)
                                const total=count('枝叶'),near=count('近景枝叶')
                                if(!total || total!==count('枝干') || total!==count('树下漫影'))
                                    throw Error('Missing tree instances')
                                if(overview ? total!==planted.length : near>[18,48,92][level])
                                    throw Error('Unexpected tree budget')
                                peak=Math.max(peak,total)
                                triangles=Math.max(triangles,meshes.reduce((a,m)=>a+m.count*m.geometry.index.count/3,0))
                            }
                        }
                        budgets.push({overview,level,peak,triangles})
                    }
                }
                return {anchors:planted.length,violations:violations.length,budgets}
            }""")
            print(result)
            assert result['anchors'] == 3614 and result['violations'] == 0
            browser.close()
    finally:
        server.shutdown()
