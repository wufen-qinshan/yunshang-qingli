"""Exercise two independent browser sessions against the local Compose service."""
import os
from uuid import uuid4

from playwright.sync_api import sync_playwright, expect

BASE = 'http://127.0.0.1:8820'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def student(browser, name, mobile, errors):
    page = browser.new_page(viewport=dict(width=390 if mobile else 1200, height=800),
                            has_touch=mobile, device_scale_factor=0.5)
    page.set_default_timeout(90000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("localStorage.setItem('walk-quality','low')")
    page.goto(BASE, wait_until='domcontentloaded')
    expect(page.locator('#showcase[data-station="p22"]')).to_be_visible(timeout=30000)
    expect(page.locator('iframe')).to_have_count(0)
    if mobile:
        page.locator('#more').tap()
        page.locator('#directory .quick a[href="/campus.html?panel=route"]').tap()
    else:
        page.locator('#next300').click()
        expect(page.locator('#showcase')).to_have_attribute('data-station', 'p23')
        page.locator('#route300').click()
        expect(page.get_by_label('终点', exact=True)).to_have_value('p23', timeout=30000)
        page.get_by_label('终点', exact=True).select_option('p22')
    expect(page.locator('iframe')).to_have_attribute('src', '/scene.html?place=p29', timeout=30000)
    expect(page.get_by_label('终点', exact=True)).to_have_value('p22', timeout=30000)
    expect(page.locator('.stats')).to_contain_text('406', timeout=30000)
    button(page, '交换起终点').click()
    expect(page.get_by_label('起点', exact=True)).to_have_value('p22')
    button(page, '交换起终点').click()
    button(page, '账号').click()
    button(page, '注册账号').click()
    page.get_by_label('昵称').fill(name)
    page.get_by_label('邮箱').fill(uuid4().hex + '@example.test')
    page.get_by_label('密码', exact=True).fill(uuid4().hex)
    button(page, '注册并登录').click()
    button(page, '退出登录').wait_for()
    button(page, '路线').click()
    button(page, '☆ 收藏').click()
    button(page, '★ 已收藏').wait_for()
    button(page, '账号').click()
    page.locator('.save button').first.click()
    button(page, '★ 已收藏').wait_for()
    frame = page.frame_locator('iframe')
    frame.locator('#nameplates').wait_for(state='attached')
    frame.locator('#loading').wait_for(state='hidden')
    if mobile:
        button(page, '收起').click()
        frame.locator('#pals27').click()
    else:
        button(page, '同行').click()
    button(page, '加入房间').click()
    page.get_by_text('已连接', exact=False).wait_for()
    return page


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                 args=['--enable-unsafe-swiftshader'])
    errors = []
    a = student(browser, '西海', False, errors)
    b = student(browser, '唐古', True, errors)
    for page, peer in [(a, '唐古'), (b, '西海')]:
        tag = page.frame_locator('iframe').locator('#nameplates [data-uid]')
        expect(tag).to_contain_text(peer, timeout=90000)
    a.get_by_label('消息', exact=True).fill('在正南门集合')
    button(a, '发送').click()
    expect(b.get_by_role('log')).to_contain_text('在正南门集合', timeout=30000)
    button(a, '离开房间').click()
    expect(b.frame_locator('iframe').locator('#nameplates [data-uid]')).to_have_count(0, timeout=30000)
    button(b, '账号').click()
    button(b, '退出登录').click()
    button(b, '登录').wait_for()
    assert not errors, errors[:2]
    print('PASS desktop + mobile: accounts, saved routes, scene bridge, peer avatars and chat')
    browser.close()
