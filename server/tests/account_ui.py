"""Run registration, reset and deletion in the connected browser client."""
import os
import unittest
from playwright.async_api import async_playwright
from accounts import Accounts as Exchange


class AccountPage(unittest.IsolatedAsyncioTestCase):
    session = Exchange.session

    async def test_lifecycle(self):
        await Exchange.start(self)
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None)
            try:
                for width in (1140,390):
                    email = f'guest{width}@example.test'
                    page = await browser.new_page(viewport=dict(width=width,height=820),has_touch=width==390)
                    page.set_default_timeout(12000)
                    errors=[]
                    page.on('pageerror',lambda e: errors.append(str(e)))
                    await page.goto(self.base+'/member.html')
                    for mode,password in [('register','temp-demo-password'),('reset','next-demo-password')]:
                        await page.click('#switch' if mode=='register' else '#forgot')
                        await page.fill('#email',email)
                        await page.fill('#password',password)
                        await page.click('#sendCode')
                        await page.wait_for_function("()=>document.querySelector('#sendCode').textContent==='重新发送'")
                        await page.fill('#code',self.mail[email,mode])
                        await page.click('#submit')
                        if mode=='register':
                            await page.click('#logout')
                    await page.wait_for_selector('#forgot')
                    await page.fill('#email',email)
                    await page.fill('#password',password)
                    await page.click('#submit')
                    await page.click('#closure summary')
                    await page.fill('#currentPassword',password)
                    await page.check('#confirmErase')
                    await page.click('#eraseAccount button')
                    await page.wait_for_selector('#auth')
                    assert '已注销' in await page.inner_text('#status')
                    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    assert not errors, errors
                    await page.close()
            finally:
                await browser.close()


if __name__=='__main__':
    unittest.main(module=None,argv=['account_ui','__main__.AccountPage'])
