#!/usr/bin/env python3
"""Check deploy artifact, relative paths, cache coverage, and JS syntax."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
from urllib.parse import urlsplit, unquote
from build_pwa import ROOT, OUT, APP, PUBLIC_MODELS, QR_IDS, MODELS, normalize_url
import argparse


def require(ok, message):
    if not ok:
        raise AssertionError(message)


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        self.links.extend(value for key, value in attrs if key in ('href','src') and value)


def check_link(value):
    u = urlsplit(value)
    if u.scheme or u.netloc or not u.path:
        return
    require(not u.path.startswith('/'), f'Root-relative path breaks repository Pages URL: {value}')
    target = (OUT / unquote(u.path)).resolve()
    require(target.is_relative_to(OUT.resolve()) and target.exists(), f'Broken relative link: {value}')


def main(base_url):
    expected = set(APP) | {'sw.js'} | {'modelle/' + p for p in PUBLIC_MODELS}
    if base_url:
        expected |= {f'assets/qr-{p}.png' for p in QR_IDS}
    actual = {p.relative_to(OUT).as_posix() for p in OUT.rglob('*') if p.is_file()}
    require(actual == expected, f'Unexpected or missing published files: {actual ^ expected}')
    for name in PUBLIC_MODELS:
        require((MODELS / name).read_bytes() == (OUT / 'modelle' / name).read_bytes(), f'Model drift: {name}')
    for name in ('index.html', 'anleitung.html', 'stand.html'):
        parser = Links()
        parser.feed((OUT / name).read_text(encoding='utf-8'))
        for link in parser.links:
            check_link(link)
        if name == 'stand.html' and base_url:
            for ident in QR_IDS:
                dest = normalize_url(base_url) + ('#challenge' if ident == 'challenge' else '#guide-' + ident)
                require(dest in parser.links, f'Wrong QR destination: {ident}')
    manifest = json.loads((OUT / 'manifest.webmanifest').read_text())
    for key in ('id', 'start_url', 'scope'):
        require(manifest[key].startswith('./'), f'Manifest {key} must be relative')
        check_link(manifest[key])
    for icon in manifest['icons']:
        check_link(icon['src'])
    worker = (OUT / 'sw.js').read_text(encoding='utf-8')
    require(re.search(r"const VERSION = '[a-f0-9]{20}';", worker), 'Missing cache version')
    precache = set(json.loads(re.search(r'const FILES = (\[.*?\]);', worker).group(1)))
    require(precache == {'./'} | {'./' + p for p in expected - {'sw.js'}}, 'Precache does not match public files')
    for path in OUT.glob('*.js'):
        subprocess.run(['node', '--check', str(path)], check=True)
        for link in re.findall(r'(?:href|src)=["\']([^"\']+)["\']', path.read_text(encoding='utf-8')):
            if '${' not in link:
                check_link(link)
    print(f'PASS: {len(actual)} files, public allowlist, CAD identity, paths, manifest, precache, JavaScript syntax.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', help='Expected public HTTPS base URL for generated QR codes')
    main(parser.parse_args().base_url)
