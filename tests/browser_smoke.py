"""Exercise the built science explorer at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.locator('#loading').wait_for(state='hidden')
                radar = page.locator('.radar img')
                assert radar.evaluate('image => image.complete && image.naturalWidth > 0')
                assert 'six hours' in page.locator('#evidence').inner_text()
                page.locator('#kind').select_option('After')
                assert page.locator('#name').inner_text() == '2020 VT4 · 2020-11-13'
                assert '1 calendar day after' in page.locator('#result').inner_text()
                page.locator('#kind').select_option('Before')
                assert page.locator('#object option').count() >= 2
                page.locator('#object').select_option('2024 MK@2024-06-29')
                assert "thirteen days" in page.locator('#evidence').inner_text()
                assert "place discovery before" in page.locator('#sample-result').inner_text()
                assert "planetary-radar" in page.locator('#discovery-report').get_attribute('href')
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.set_viewport_size({"width": 320, "height": 700})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.locator('#reset').click()
                page.locator('#query').fill('2020cd3')
                assert page.locator('#object option').count() >= 2
                page.get_by_role('link', name='Open 2020 CD3 on 2018-05-09').click()
                assert 'same calendar day' in page.locator('#result').inner_text()
                page.get_by_role('link', name='Open 2020 CD3 on 2019-04-04').click()
                assert 'before the encounter' in page.locator('#result').inner_text()
                url = page.locator('#permalink').get_attribute('href')
                page.locator('#query').fill('nothing matches')
                assert page.locator('#pass').is_hidden()
                page.goto(url)
                page.locator('#loading').wait_for(state='hidden')
                assert '2019-04-04' in page.locator('#name').inner_text()
                page.locator('#reviewed').check()
                assert page.locator('#object option').count() >= 12
                page.locator('#order').select_option('near')
                distances = [int(v.replace(',', '')) for v in page.locator('#rows td:nth-child(3)').all_text_contents()]
                assert distances == sorted(distances)
                assert page.locator('#examples a').count() == 4
                page.locator('#examples a').nth(2).click()
                page.locator('#loading').wait_for(state='hidden')
                assert 'after closest approach' in page.locator('#verdict').inner_text()
                assert '2,946 km' in page.locator('#height').inner_text()
                assert 'dates alone' in page.locator('#meaning').inner_text()
                assert page.evaluate("document.activeElement.id") == 'name'
                page.locator('#query').fill('nothing matches')
                page.locator('#examples a').nth(2).click()
                assert page.locator('#pass').is_visible()
                page.locator('#examples a').last.click()
                page.locator('#loading').wait_for(state='hidden')
                assert 'earlier image' in page.locator('#meaning').inner_text()
                page.locator('#other-passes a').click()
                page.locator('#loading').wait_for(state='hidden')
                assert '2018-05-09' in page.locator('#name').inner_text()
                page.locator('#object').select_option('2025 UC11@2025-10-30')
                assert 'haven’t checked' in page.locator('#verdict').inner_text()
                assert page.locator('#discovery-report').is_hidden()
                assert page.locator('#other-passes').is_hidden()
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, filters, source evidence and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
