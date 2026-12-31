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
                for route in ['fold', 'ripple', 'slope']:
                    page.goto(base + '#' + route)
                    simulation = page.locator('.sand-canvas')
                    expect(simulation).to_be_visible()
                    expect(page.locator('.sand-sim-status')).to_be_visible()
                    if route == 'fold':
                        fullscreen = page.locator('[data-sand-fullscreen]')
                        fullscreen.click()
                        expect(fullscreen).to_have_attribute('aria-expanded', 'true')
                        assert simulation.evaluate(
                            "(canvas) => document.fullscreenElement === canvas.closest('.sand-simulation') || canvas.closest('.sand-simulation').classList.contains('is-expanded')"
                        ), 'Fullscreen view did not open'
                        fullscreen.click()
                        expect(fullscreen).to_have_attribute('aria-expanded', 'false')
                        assert float(simulation.get_attribute('data-seed-void-ratio')) < 0.05, (
                            'Fold sand was not seeded as a closely packed bed'
                        )
                        initial_relief = float(simulation.get_attribute('data-fold-relief'))
                        page.locator('#shorten').evaluate("(e) => { e.value = '60'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
                    elif route == 'ripple':
                        grain_size = page.locator('[data-grain-size]')
                        material = page.locator('[data-sand-material]')
                        environment = page.locator('[data-sand-environment]')
                        assert simulation.evaluate(
                            "(canvas) => canvas.getBoundingClientRect().height / canvas.getBoundingClientRect().width > 0.55"
                        ), 'Ripple canvas should be taller to show more of the vessel'
                        expect(page.locator('[data-sim-speed]')).to_have_value('8')
                        expect(page.locator('#freq')).to_have_attribute('min', '0.2')
                        expect(page.locator('#hub')).to_have_value('40')
                        expect(page.locator('#freq')).to_have_value('1')
                        expect(simulation).to_have_attribute('data-current-grain', 'fine')
                        expect(material.locator('option')).to_have_count(5)
                        material.select_option('shell')
                        expect(page.locator('[data-sand-material-fact]')).to_contain_text('Muschel- und Kalksand')
                        material.select_option('quartz')
                        expect(environment).to_have_value('tank')
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                        assert float(simulation.get_attribute('data-seed-void-ratio')) < 0.05, (
                            'Ripple sand was not seeded as a closely packed bed'
                        )
                        profile = page.locator('.ripple-profile')
                        expect(profile).to_be_visible()
                        expect(page.locator('button[data-ripple-view="model"]')).to_have_attribute('aria-pressed', 'true')
                        expect(simulation).to_have_attribute('data-ripple-view', 'model')
                        expect(page.locator('[data-ripple-guidance]')).to_contain_text('Starte die Wellen')
                        grain_pixels = """canvas => {
                            const {width, height} = canvas;
                            const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
                            let outlines = 0, volcanic = 0;
                            for (let y = Math.floor(height * 315 / 420); y < Math.floor(height * 372 / 420); y++) {
                                for (let x = Math.floor(width * 100 / 720); x < Math.floor(width * 610 / 720); x++) {
                                    const i = 4 * (y * width + x);
                                    if (pixels[i] < 190 && pixels[i + 1] < 155 && pixels[i + 2] < 125) outlines++;
                                    if (pixels[i] < 120 && pixels[i + 1] < 120 && pixels[i + 2] < 120) volcanic++;
                                }
                            }
                            return {outlines, volcanic};
                        }"""
                        fine_count = int(simulation.get_attribute('data-grain-count-fine'))
                        fine_pixels = simulation.evaluate(grain_pixels)
                        fine_profile = profile.screenshot()
                        grain_size.select_option('medium')
                        expect(simulation).to_have_attribute('data-current-grain', 'medium')
                        assert int(simulation.get_attribute('data-grain-count-fine')) == fine_count
                        assert simulation.evaluate(grain_pixels) == fine_pixels, (
                            'Selecting a new grain size must not change the existing bed'
                        )
                        page.locator('[data-sand-reset]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.grainCountMedium) > 0"
                        )
                        medium_pixels = simulation.evaluate(grain_pixels)
                        assert profile.screenshot() != fine_profile, (
                            'Medium grains should also be visible in the magnified ripple model'
                        )
                        grain_size.select_option('coarse')
                        page.locator('[data-sand-reset]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.grainCountCoarse) > 0"
                        )
                        coarse_pixels = simulation.evaluate(grain_pixels)
                        assert fine_pixels['outlines'] > medium_pixels['outlines'] > coarse_pixels['outlines'] > 100, (
                            'Fine, medium, and coarse grains must be visibly distinct in the main model'
                        )
                        material.select_option('volcanic')
                        page.locator('[data-sand-reset]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.materialCountVolcanic) > 0"
                        )
                        assert simulation.evaluate(grain_pixels)['volcanic'] > 100, (
                            'A reset bed should show the selected volcanic material'
                        )
                        material.select_option('quartz')
                        grain_size.select_option('fine')
                        page.locator('[data-sand-reset]').click()
                        expect(simulation).to_have_attribute('data-grain-count-coarse', '0')
                        grain_size.select_option('coarse')
                        material.select_option('volcanic')
                        page.locator('[data-add-sand]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.materialCountVolcanic) > 0"
                        )
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                        page.locator('[data-sand-play]').click()
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'false')
                        assert int(simulation.get_attribute('data-grain-count-fine')) == fine_count
                        assert simulation.evaluate(grain_pixels)['volcanic'] > 20, (
                            'A coarse volcanic layer must be visible above the existing fine sand'
                        )
                        material.select_option('quartz')
                        grain_size.select_option('fine')
                        page.locator('[data-sand-reset]').click()
                        expect(simulation).to_have_attribute('data-material-count-volcanic', '0')
                        bed_relief = """canvas => {
                            const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
                            const heights = [];
                            for (let x = 80; x <= 640; x += 5) {
                                for (let y = 260; y < 376; y++) {
                                    const px = Math.min(canvas.width - 1, Math.floor(x * canvas.width / 720));
                                    const py = Math.min(canvas.height - 1, Math.floor(y * canvas.height / 420));
                                    const i = (py * canvas.width + px) * 4;
                                    if (pixels[i] >= 130 && pixels[i] > pixels[i + 1] + 15
                                        && pixels[i + 1] > pixels[i + 2] + 10) {
                                        heights.push(y);
                                        break;
                                    }
                                }
                            }
                            return heights.length ? Math.max(...heights) - Math.min(...heights) : 0;
                        }"""
                        initial_main_relief = simulation.evaluate(bed_relief)
                        initial_profile = profile.screenshot()
                        page.locator('[data-sand-play]').click()
                        page.wait_for_function(
                            """() => {
                                const profile = document.querySelector('.ripple-profile');
                                return Number(profile.dataset.peaks) >= 3
                                    && Number(profile.dataset.relief) >= 10;
                            }""",
                            timeout=90000
                        )
                        assert profile.screenshot() != initial_profile, (
                            'The ripple model should visibly develop multiple crests'
                        )
                        expect(page.locator('.ripple-profile-status')).to_contain_text('Kämme erkennbar')
                        assert abs(float(profile.get_attribute('data-mass'))) < 0.0001, (
                            'The ripple model must conserve sediment'
                        )
                        frequency = page.locator('#freq')
                        frequency.focus()
                        cycles_before_change = int(simulation.get_attribute('data-ripple-cycles'))
                        frequency.press('Home')
                        expect(frequency).to_have_value('0.2')
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                        assert int(simulation.get_attribute('data-ripple-cycles')) >= cycles_before_change, (
                            'Changing frequency must not rewind the simulated wave count'
                        )
                        expect(page.locator('[data-ripple-guidance]')).to_contain_text(
                            'Welle bewegt hier keinen Sand', timeout=45000
                        )
                        cycles_before_resume = int(simulation.get_attribute('data-ripple-cycles'))
                        frequency.press('End')
                        expect(frequency).to_have_value('1.1')
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                        page.wait_for_function(
                            "(before) => Number(document.querySelector('.sand-canvas').dataset.rippleCycles) > before",
                            arg=cycles_before_resume,
                            timeout=30000
                        )
                        page.locator('[data-sand-play]').click()
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'false')
                        assert simulation.evaluate(bed_relief) > initial_main_relief + 8, (
                            'Multiple ripples must be visible in the main vessel, not just the magnified profile'
                        )
                        paused_profile = profile.get_attribute('data-relief')
                        page.wait_for_timeout(500)
                        assert profile.get_attribute('data-relief') == paused_profile, (
                            'The ripple model must not evolve while paused'
                        )
                        page.locator('button[data-ripple-view="grains"]').click()
                        expect(simulation).to_have_attribute('data-ripple-view', 'grains')
                        expect(page.locator('button[data-ripple-view="grains"]')).to_have_attribute('aria-pressed', 'true')
                        assert profile.get_attribute('data-relief') == paused_profile, (
                            'Switching views must preserve the ripple model state'
                        )
                        page.locator('[data-sand-reset]').click()
                        expect(profile).to_have_attribute('data-peaks', '0')
                        tank_view = simulation.screenshot()
                        environment.select_option('beach')
                        expect(simulation).to_have_attribute('data-ripple-environment', 'beach')
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                        assert simulation.screenshot() != tank_view, (
                            'Selecting the beach did not change the modeled environment'
                        )
                        page.locator('[data-sim-speed]').select_option('4')
                        page.locator('#hub').evaluate(
                            "(e) => { e.value = '40'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        page.locator('#freq').evaluate(
                            "(e) => { e.value = '1.1'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        beach_view = simulation.screenshot()
                        page.locator('#beat').click()
                        page.wait_for_timeout(800)
                        assert simulation.screenshot() != beach_view, (
                            'The beach simulation did not respond to wave forcing'
                        )
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                        page.locator('#beat').click()
                        environment.select_option('tank')
                        expect(simulation).to_have_attribute('data-ripple-environment', 'tank')
                        page.locator('#hub').evaluate(
                            "(e) => { e.value = '40'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        page.locator('#freq').evaluate(
                            "(e) => { e.value = '1.1'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        fill_pixels = page.evaluate("""() => {
                            const canvas = document.querySelector('.sand-canvas');
                            const context = canvas.getContext('2d');
                            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
                            let count = 0;
                            for (let index = 0; index < pixels.length; index += 4) {
                                if (pixels[index] === 210 && pixels[index + 1] === 173 && pixels[index + 2] === 115) {
                                    count++;
                                }
                            }
                            return count;
                        }""")
                        assert fill_pixels > 0, (
                            'The simulated sand mass should fill the space beneath the grains'
                        )
                        fine_count = int(simulation.get_attribute('data-grain-count'))
                        grain_size.select_option('medium')
                        expect(simulation).to_have_attribute('data-current-grain', 'medium')
                        assert int(simulation.get_attribute('data-grain-count-fine')) == fine_count, (
                            'Changing the selected grain size should preserve the existing sand bed'
                        )
                        assert int(simulation.get_attribute('data-grain-count-medium')) == 0
                        grain_size.select_option('fine')
                        expect(simulation).to_have_attribute('data-current-grain', 'fine')
                        environment.select_option('sea')
                        expect(simulation).to_have_attribute('data-ripple-boundary', 'periodic')
                        expect(page.locator('[data-sea-controls]')).to_be_visible()
                        initial_orbital_speed = float(simulation.get_attribute('data-ripple-orbital-speed'))
                        initial_wavelength = float(simulation.get_attribute('data-ripple-wave-length'))
                        page.locator('[data-sea-period]').select_option('10')
                        page.wait_for_function(
                            "(initial) => Math.abs(Number(document.querySelector('.sand-canvas').dataset.rippleWaveLength) - initial) > 1",
                            arg=initial_wavelength
                        )
                        page.locator('[data-sea-period]').select_option('6')
                        page.locator('[data-sea-wave-height]').select_option('1')
                        page.wait_for_function(
                            "(initial) => Math.abs(Number(document.querySelector('.sand-canvas').dataset.rippleOrbitalSpeed) - initial) > 0.01",
                            arg=initial_orbital_speed
                        )
                        assert float(simulation.get_attribute('data-ripple-wave-length')) > 0
                        page.locator('[data-sea-wave-height]').select_option('0.6')
                        expect(page.locator('#beat')).to_be_hidden()
                        sea_view = simulation.screenshot()
                        page.locator('[data-sim-speed]').select_option('4')
                        page.locator('[data-sand-play]').click()
                        expect(page.locator('.sand-sim-status')).to_contain_text('Offenes Meer')
                        page.wait_for_timeout(800)
                        assert simulation.screenshot() != sea_view, (
                            'Open-sea wave motion did not animate'
                        )
                        expect(simulation).to_have_attribute('data-ripple-boundary', 'periodic')
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                        assert abs(float(profile.get_attribute('data-mass'))) < 0.0001, (
                            'The periodic ripple model must conserve sediment'
                        )
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                        page.locator('[data-sand-play]').click()
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'false')
                        environment.select_option('tank')
                        expect(page.locator('#beat')).to_be_visible()
                        expect(page.locator('[data-sea-controls]')).to_be_hidden()
                        page.locator('button[data-ripple-view="model"]').click()
                        page.locator('[data-sim-speed]').select_option('1')
                        page.locator('#hub').evaluate(
                            "(e) => { e.value = '20'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        page.locator('#freq').evaluate(
                            "(e) => { e.value = '0.5'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        weak_profile = profile.get_attribute('data-relief')
                        page.locator('[data-sand-play]').click()
                        page.wait_for_timeout(800)
                        assert float(simulation.get_attribute('data-ripple-shields')) < 0.02, (
                            'Low wave forcing should remain below the fine-sand transport threshold'
                        )
                        assert float(simulation.get_attribute('data-ripple-mobility')) == 0, (
                            'Sub-threshold waves should produce zero modeled fluid mobility'
                        )
                        assert profile.get_attribute('data-relief') == weak_profile, (
                            'The ripple profile must not grow under sub-threshold forcing'
                        )
                        expect(page.locator('.sand-sim-status')).to_contain_text(
                            'unter der geschätzten Transportgrenze'
                        )
                        page.locator('[data-sim-speed]').select_option('8')
                        expect(page.locator('[data-ripple-guidance]')).to_contain_text(
                            'Welle bewegt hier keinen Sand', timeout=45000
                        )
                        page.locator('#hub').evaluate(
                            "(e) => { e.value = '40'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        page.locator('#freq').press('End')
                        expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                        page.wait_for_function(
                            """() => {
                                const profile = document.querySelector('.ripple-profile');
                                return Number(profile.dataset.peaks) >= 3
                                    && Number(profile.dataset.relief) >= 10;
                            }""",
                            timeout=90000
                        )
                        assert simulation.evaluate(bed_relief) > initial_main_relief + 8, (
                            'Increasing weak waves while running should form ripples in the vessel'
                        )
                        page.locator('#beat').click()
                        page.locator('[data-sand-reset]').click()
                        page.locator('button[data-ripple-view="grains"]').click()
                        page.locator('[data-sim-speed]').select_option('4')
                        page.locator('#hub').evaluate(
                            "(e) => { e.value = '40'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        page.locator('#freq').evaluate(
                            "(e) => { e.value = '1.1'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                    else:
                        page.locator('[data-sand-material]').select_option('angular')
                        expect(page.locator('[data-sand-material-fact]')).to_contain_text('Kantkies')
                    before = simulation.screenshot()
                    page.locator('[data-sand-play]').click()
                    expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'true')
                    if route == 'fold':
                        page.locator('[data-sim-speed]').select_option('4')
                        expect(simulation).to_have_attribute('data-simulation-speed', '4')
                    if route == 'ripple':
                        expect(page.locator('#beat')).to_contain_text('Taktgeber stoppen')
                    page.wait_for_timeout(800)
                    assert simulation.screenshot() != before, f'{route} simulation did not change when played'
                    if route == 'fold':
                        expect(page.locator('.sand-sim-status')).to_contain_text('Schieber steht', timeout=5000)
                        assert float(simulation.get_attribute('data-simulation-time')) > 1.5, (
                            'Changing simulation speed while running did not accelerate simulation time'
                        )
                        relief = float(simulation.get_attribute('data-fold-relief'))
                        assert relief > initial_relief + 2, f'Compressed layers did not buckle: {initial_relief:.1f}px to {relief:.1f}px'
                        before = simulation.screenshot()
                        page.locator('#shorten').evaluate("(e) => { e.value = '20'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
                        page.locator('[data-sand-play]').click()
                        page.wait_for_timeout(800)
                        assert simulation.screenshot() != before, 'Fold slider did not change simulated layers'
                        fine_count = int(simulation.get_attribute('data-grain-count-fine'))
                        before = simulation.screenshot()
                        initial_quartz_count = int(simulation.get_attribute('data-material-count-quartz'))
                        page.locator('[data-sand-material]').select_option('volcanic')
                        expect(page.locator('[data-sand-material-fact]')).to_contain_text('Vulkansand')
                        page.locator('[data-grain-size]').select_option('coarse')
                        expect(simulation).to_have_attribute('data-current-grain', 'coarse')
                        assert int(simulation.get_attribute('data-grain-count-fine')) == fine_count, (
                            'Changing grain size should preserve grains already in the bed'
                        )
                        page.locator('[data-add-sand]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.grainCountCoarse) > 0"
                        )
                        assert int(simulation.get_attribute('data-grain-count')) > fine_count
                        assert int(simulation.get_attribute('data-material-count-quartz')) == initial_quartz_count
                        assert int(simulation.get_attribute('data-material-count-volcanic')) > 0
                        assert simulation.screenshot() != before, 'Adding a coarse layer did not change the visible sand bed'
                    elif route == 'ripple':
                        page.wait_for_timeout(3500)
                        relief = float(simulation.get_attribute('data-ripple-grain-relief'))
                        cycles = simulation.get_attribute('data-ripple-cycles')
                        grain_travel = float(simulation.get_attribute('data-ripple-grain-travel'))
                        assert simulation.get_attribute('data-simulation-speed') == '4'
                        assert int(cycles) >= 8 and grain_travel > 1, (
                            f'Wave forcing did not move exposed grains: max travel {grain_travel:.1f}px after {cycles} cycles'
                        )
                        assert simulation.screenshot() != before, 'Wave forcing did not change the particle view'
                        assert not page.locator('.sand-sim-status').inner_text().startswith(
                            'Rippelbildung im Kornbett sichtbar'
                        ), 'The status must not claim a synthetic ripple bedform'
                        assert relief >= 0, 'Particle-derived bed relief must remain non-negative'
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                        assert page.evaluate("""async () => {
                            const canvas = document.querySelector('.sand-canvas');
                            for (let index = 0; index < 40; index++) {
                                await new Promise(resolve => setTimeout(resolve, 50));
                                if (canvas.dataset.rippleBounds !== 'inside') return false;
                            }
                            return true;
                        }"""), 'A ripple grain crossed the tank boundary during animation'
                        page.locator('#hub').evaluate(
                        "(e) => { e.value = '30'; e.dispatchEvent(new Event('input', {bubbles: true})); }"
                        )
                        before = simulation.screenshot()
                        page.locator('#hub').evaluate("(e) => { e.value = '40'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
                        assert simulation.screenshot() != before, 'Ripple hub slider did not change simulated waves'
                        grain_size.select_option('coarse')
                        page.locator('[data-add-sand]').click()
                        page.wait_for_function(
                            "Number(document.querySelector('.sand-canvas').dataset.grainCountCoarse) > 0"
                        )
                        expect(simulation).to_have_attribute('data-ripple-bounds', 'inside')
                    else:
                        expect(page.locator('.sand-sim-status')).to_contain_text('Körner rieseln')
                    page.locator('[data-sand-reset]').click()
                    expect(page.locator('[data-sand-play]')).to_have_attribute('aria-pressed', 'false')
                    if route == 'ripple':
                        expect(page.locator('#beat')).to_contain_text('Taktgeber starten')
                    if route == 'slope':
                        expect(page.locator('.sand-sim-status')).to_contain_text('Wähle Material')
                for route in ['stand','challenge','guide-fold','guide-ripple','guide-slope','notebook','showcase','training-fold','training-ripple','training-slope']:
                    page.goto(base + '#' + route)
                    expect(page.locator('main h1')).to_be_visible()
                page.goto(base + '#fold')
                expect(page.locator('main h1')).to_contain_text('Wie entstehen Gebirge?')
                assert page.evaluate("async () => (await fetch('modelle/STL/GeoFold_Base.stl')).ok")
                canvas = page.locator('.stl-canvas')
                expect(canvas).to_have_attribute('data-loaded', 'GeoFold_Base.stl', timeout=30000)
                before = canvas.screenshot()
                page.get_by_role('button', name='Nach rechts drehen').click()
                assert canvas.screenshot() != before, 'Rotation did not change the 3D preview'
                for route, files in [
                    ('fold', ['GeoFold_Pusher.stl']),
                    ('ripple', ['GeoRipple_Tray.stl']),
                    ('slope', ['GeoSlope_Tube.stl', 'GeoSlope_Gauge.stl']),
                ]:
                    page.goto(base + '#' + route)
                    for filename in files:
                        page.locator('#stl-file').select_option(filename)
                        expect(page.locator('.stl-canvas')).to_have_attribute('data-loaded', filename, timeout=30000)
                page.goto(base + '#fold')
                expect(page.locator('.stl-canvas')).to_have_attribute('data-loaded', 'GeoFold_Base.stl', timeout=30000)
                page.evaluate("""() => {
                    const originalFetch = window.fetch;
                    window.fetch = (...args) => args[0].includes('GeoFold_Pusher.stl')
                        ? new Promise(resolve => setTimeout(() => resolve(new Response('', {status: 404})), 500))
                        : originalFetch(...args);
                }""")
                page.locator('#stl-file').select_option('GeoFold_Pusher.stl')
                expect(page.locator('.stl-canvas')).not_to_have_attribute('data-loaded', 'GeoFold_Base.stl')
                expect(page.locator('.stl-status')).to_contain_text('konnte nicht geladen werden')
                expect(page.locator('a[download][href$="GeoFold_Pusher.stl"]')).to_be_visible()
                unavailable = context.new_page()
                unavailable.add_init_script("""(() => {
                    const getContext = HTMLCanvasElement.prototype.getContext;
                    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                        return type === 'webgl' ? null : getContext.call(this, type, ...args);
                    };
                })()""")
                unavailable.goto(base + '#fold')
                expect(unavailable.locator('.stl-status')).to_contain_text('nicht verfügbar')
                expect(unavailable.locator('a[download][href$="GeoFold_Base.stl"]')).to_be_visible()
                unavailable.close()
                page.goto(base + 'stand.html')
                expect(page.locator('.sheet')).to_have_count(4)
                expect(page.locator('.qr')).to_have_count(4)
                context.set_offline(True)
                page.goto(base + '#guide-ripple', wait_until='domcontentloaded')
                expect(page.locator('main h1')).to_be_visible()
                page.reload(wait_until='domcontentloaded')
                expect(page.locator('main h1')).to_be_visible()
                assert page.evaluate("async () => (await fetch('modelle/STL/GeoFold_Base.stl')).ok")
                page.goto(base + '#fold', wait_until='domcontentloaded')
                expect(page.locator('.stl-canvas')).to_have_attribute('data-loaded', 'GeoFold_Base.stl', timeout=30000)
                page.locator('#stl-file').select_option('GeoFold_Pusher.stl')
                expect(page.locator('.stl-canvas')).to_have_attribute('data-loaded', 'GeoFold_Pusher.stl', timeout=30000)
                page.goto(base + 'stand.html', wait_until='domcontentloaded')
                expect(page.locator('.sheet')).to_have_count(4)
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)
    print('PASS: Chromium HTTP subpath, routes, mobile widths, STL viewer and CAD download, service worker, offline reload and stand cards.')


if __name__ == '__main__':
    run()
