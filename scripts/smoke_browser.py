#!/usr/bin/env python3
"""Test a real HTTP site at a repository-style subpath, including offline use."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
import os
import shutil
from playwright.sync_api import sync_playwright, expect
from build_pwa import OUT


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def run():
    with TemporaryDirectory() as temp:
        shutil.copytree(OUT, Path(temp) / 'geolab-test')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=temp))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f'http://127.0.0.1:{server.server_port}/geolab-test/'
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None)
                context = browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='allow', accept_downloads=True)
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(base, wait_until='domcontentloaded')
                expect(page.locator('main h1')).to_contain_text('Die Erde.')
                page.wait_for_function('!!navigator.serviceWorker.controller', timeout=30000)
                assert page.evaluate('navigator.serviceWorker.controller.scriptURL.endsWith("/geolab-test/sw.js")')
                for route, heading in [('fold','Wie entstehen Gebirge?'), ('ripple','Wie entstehen Sandrippel?'),
                                       ('slope','Wie steil'), ('research-v3','Ein Experiment. Eine Frage.')]:
                    page.goto(base + '#' + route)
                    expect(page.locator('main h1')).to_contain_text(heading)
                    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), route
                for route in ['stand','challenge','guide-fold','guide-ripple','guide-slope','notebook','showcase','training-fold','training-ripple','training-slope']:
                    page.goto(base + '#' + route)
                    expect(page.locator('main h1')).to_be_visible()
                page.goto(base + '#fold')
                expect(page.locator('main h1')).to_contain_text('Wie entstehen Gebirge?')
                assert page.evaluate("async () => (await fetch('modelle/STL/GeoFold_Base.stl')).ok")
                page.goto(base + 'stand.html')
                expect(page.locator('.sheet')).to_have_count(4)
                expect(page.locator('.qr')).to_have_count(4)
                context.set_offline(True)
                page.goto(base + '#guide-ripple', wait_until='domcontentloaded')
                expect(page.locator('main h1')).to_be_visible()
                page.reload(wait_until='domcontentloaded')
                expect(page.locator('main h1')).to_be_visible()
                assert page.evaluate("async () => (await fetch('modelle/STL/GeoFold_Base.stl')).ok")
                page.goto(base + 'stand.html', wait_until='domcontentloaded')
                expect(page.locator('.sheet')).to_have_count(4)
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)
    print('PASS: Chromium HTTP subpath, routes, mobile widths, CAD download, service worker, offline reload and stand cards.')


if __name__ == '__main__':
    run()
