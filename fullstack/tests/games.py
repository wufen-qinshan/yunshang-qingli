"""Check the real full-stack game launcher and the embedded Three.js controls."""
import os

from playwright.sync_api import expect, sync_playwright

BASE = 'http://127.0.0.1:8820'


def check(browser, mobile):
    page = browser.new_page(viewport=dict(width=390 if mobile else 1160, height=790),
                            has_touch=mobile, device_scale_factor=0.5)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("localStorage.setItem('walk-quality','low')")
    page.set_default_timeout(90000)
    scene = page.frame_locator('iframe')

    def press(locator):
        if mobile:
            locator.tap()
        else:
            locator.click()

    def button(name):
        return page.get_by_role('button', name=name, exact=True)

    try:
        page.goto(BASE + ('/game.html' if mobile else '/'), wait_until='domcontentloaded')
        if not mobile:
            press(page.get_by_role('link', name='游戏', exact=True))
        lobby = page.get_by_role('dialog', name='校园游戏')
        lobby.wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for name in ('高原来信', '探索任务', '自由玩'):
            press(button(name))
            expect(lobby.locator('.game-list button')).to_have_count(4)
        press(lobby.locator('.drive-cover'))
        expect(page).to_have_url(BASE + '/campus.html?play=drive')
        road = scene.locator('#road43')
        scene.locator('#road43[data-mode=drive]').wait_for(state='attached')
        scene.locator('#loading').wait_for(state='hidden')
        for direction in ('左转', '右转', '前进', '后退或刹车'):
            expect(road.get_by_role('button', name=direction, exact=True)).to_be_visible()
        press(scene.locator('#mount43'))
        expect(road).to_have_attribute('data-mode', 'foot', timeout=30000)
        press(scene.locator('#mount43'))
        expect(road).to_have_attribute('data-mode', 'drive', timeout=30000)
        press(scene.locator('#pause43'))
        press(scene.locator('#party59'))
        button('登录后加入').wait_for()
        press(button('收起'))
        press(scene.locator('#pause43'))
        press(scene.locator('#pauseRoad a[href="game.html"]'))
        lobby.wait_for()
        press(button('高原来信'))
        press(lobby.locator('.game-list button').first)
        press(scene.locator('#windPanel [data-wind=start]'))
        scene.locator('body.windRun').wait_for(state='attached')
        print('PASS game lobby, controls, room panel and riding story', mobile, flush=True)
        if not mobile:
            press(button('导览'))
            press(button('探索'))
            press(page.locator('.explore button').filter(has_text='角色衣橱'))
            scene.locator('#wearLook').wait_for()
            press(scene.locator('#wearLook'))
            press(page.locator('.explore button').filter(has_text='建筑与室内'))
            scene.locator('#portalPlaces a[data-place=p02]').wait_for()
            expect(scene.locator('#portalPlaces a')).to_have_count(34)
            press(scene.locator('#portalPlaces a[data-place=p02]'))
            expect(scene.locator('body.indoors #rooms')).to_have_attribute('data-place', 'p02', timeout=90000)
            print('PASS wardrobe, building list and Tanggu interior', flush=True)
        assert not errors, errors[:2]
    finally:
        page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                     args=['--enable-unsafe-swiftshader', '--mute-audio'])
        for mobile in (False, True):
            check(browser, mobile)
        browser.close()
