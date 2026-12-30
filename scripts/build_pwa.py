#!/usr/bin/env python3
"""Build the public GeoLab website from the PWA and explicitly public CAD files."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT
MODELS = ROOT / 'modelle'
OUT = ROOT / '_site'
APP = ('index.html', 'style.css', 'app.js', 'guide.js', 'research-v3.js',
       'anleitung.html', 'anleitung.js', 'stl-viewer.js', 'sand-simulation.js',
       'manifest.webmanifest', 'stand.html', 'assets/icon-192.png', 'assets/icon-512.png')
PUBLIC_MODELS = ('START_HIER.md', 'STL_PRUEFUNG.txt',
                 'STL/GeoFold_Base.stl', 'STL/GeoFold_Pusher.stl', 'STL/GeoRipple_Tray.stl',
                 'STL/GeoSlope_Tube.stl', 'STL/GeoSlope_Gauge.stl',
                 'OpenSCAD/GeoFold.scad', 'OpenSCAD/GeoRipple.scad', 'OpenSCAD/GeoSlope.scad')
QR_IDS = ('challenge', 'fold', 'ripple', 'slope')


def copy_file(src, dest):
    if not src.is_file() or src.is_symlink():
        raise ValueError(f'Expected a regular file: {src}')
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)


def normalize_url(raw):
    u = urlsplit(raw)
    if (u.scheme != 'https' or not u.hostname or u.username or u.password or
            u.query or u.fragment or any(c.isspace() for c in raw)):
        raise ValueError('Use an HTTPS Pages base URL, without query or fragment.')
    return urlunsplit((u.scheme, u.netloc, (u.path or '/').rstrip('/') + '/', '', ''))


def make_qr(site, base):
    import qrcode
    cards = site / 'stand.html'
    text = cards.read_text(encoding='utf-8')
    for ident in QR_IDS:
        dest = base + ('#challenge' if ident == 'challenge' else '#guide-' + ident)
        filename = f'assets/qr-{ident}.png'
        qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=4)
        qr.add_data(dest)
        qr.make(fit=True)
        qr.make_image(fill_color='black', back_color='white').save(site / filename)
        start, end = f'<!--QR-{ident}-start-->', f'<!--QR-{ident}-end-->'
        replacement = start + f'<a href="{html.escape(dest, quote=True)}" aria-label="Mission öffnen"><img class="qr" src="{filename}" alt="QR-Code zur Mission"></a>' + end
        text, count = re.subn(re.escape(start) + r'.*?' + re.escape(end), lambda _: replacement, text, flags=re.S)
        if count != 1:
            raise ValueError(f'Expected exactly one QR placeholder: {ident}')
    text = text.replace('QR-Platzhalter: Beim GitHub-Pages-Build werden die Codes automatisch erzeugt.',
                        'QR-Codes vor dem Druck auf echten Mobilgeräten testen.')
    cards.write_text(text, encoding='utf-8')


def build(base_url=None):
    # Use an intermediate directory so a failed build cannot publish partial output.
    with tempfile.TemporaryDirectory(prefix='.geolab-build-', dir=ROOT) as temp:
        site = Path(temp) / 'site'
        site.mkdir()
        for path in APP:
            copy_file(SOURCE / path, site / path)
        for path in PUBLIC_MODELS:
            copy_file(MODELS / path, site / 'modelle' / path)
        if base_url:
            make_qr(site, normalize_url(base_url))
        # All runtime files are cached, including generated QR codes and CAD downloads.
        files = sorted(p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file())
        worker = (SOURCE / 'sw.js').read_text(encoding='utf-8')
        digest = hashlib.sha256(worker.encode('utf-8'))
        for path in files:
            digest.update(path.encode('utf-8') + b'\0' + hashlib.sha256((site / path).read_bytes()).digest())
        version = digest.hexdigest()[:20]
        if worker.count("const VERSION = 'development';") != 1 or worker.count('const FILES = [];') != 1:
            raise ValueError('Missing service worker build markers')
        worker = worker.replace("const VERSION = 'development';", f"const VERSION = '{version}';")
        worker = worker.replace('const FILES = [];', 'const FILES = ' + json.dumps(['./'] + ['./' + p for p in files]) + ';')
        (site / 'sw.js').write_text(worker, encoding='utf-8')
        if OUT.is_symlink() or (OUT.exists() and not OUT.is_dir()):
            raise ValueError(f'Unsafe output path: {OUT}')
        if OUT.exists():
            shutil.rmtree(OUT)
        site.rename(OUT)
    print(f'Built {len(files) + 1} public files in {OUT.name}/; cache version {version}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', help='Public HTTPS site URL; enables generation of printable QR codes')
    args = parser.parse_args()
    build(args.base_url)
