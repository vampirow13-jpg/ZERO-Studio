"""Offline source checks. Needs Python 3.13 and Node.js, no installed packages."""
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import zipfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app'
WEB = APP / 'web'
sys.path.insert(0, str(APP))


def data(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def checksum(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


class LinkedFiles(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        url = attributes.get('href' if tag == 'link' else 'src')
        if url and tag in ('script', 'link') and not url.startswith(('/api/', '/profile04.js')):
            target = WEB / url.split('?')[0].lstrip('/')
            assert target.is_file(), url


def code():
    roots = (APP, ROOT / 'scripts', ROOT / 'tests', ROOT / 'resources/app')
    skip = {'vendor_text05', 'vendor_heif06', 'node_modules', '__pycache__'}
    js, py = [], []
    for base in roots:
        for folder, dirs, names in os.walk(base):
            dirs[:] = [d for d in dirs if d not in skip]
            for name in names:
                path = Path(folder) / name
                if path.suffix == '.py':
                    compile(path.read_bytes(), str(path), 'exec')
                    py.append(path)
                elif path.suffix in ('.js', '.cjs'):
                    js.append(str(path))
                elif path.suffix == '.json':
                    data(path)
    # Parse without executing the editor. The worklet is an ES module.
    parse = """
    const fs = require('node:fs'), vm = require('node:vm');
    for (const filename of JSON.parse(fs.readFileSync(0, 'utf8'))) {
      new vm.Script(fs.readFileSync(filename, 'utf8'), {filename});
    }
    """
    worklet = WEB / 'worklet05.js'
    js.remove(str(worklet))
    subprocess.run(['node', '-e', parse], input=json.dumps(js).encode(), check=True)
    subprocess.run(['node', '--check', '--input-type=module'], input=worklet.read_bytes(), check=True)
    LinkedFiles().feed((WEB / 'index.html').read_text(encoding='utf-8-sig'))
    package = data(ROOT / 'package.json')
    lock = data(ROOT / 'package-lock.json')['packages']
    assert package['license'] == 'GPL-3.0-only'
    assert package['devDependencies']['electron'] == lock['node_modules/electron']['version']
    assert (ROOT / package['main']).is_file()
    assert checksum(ROOT / 'LICENSE') == checksum(APP / 'LICENSE')
    print(f'Parsed {len(py)} Python and {1 + len(js)} JavaScript files')


def catalog():
    expected = {}
    for folder, manifest in [('content', 'manifest.json'), ('studio_content', 'catalog.json'),
                             ('typefaces', 'manifest.json')]:
        for item in data(APP / folder / manifest):
            key = folder + ':' + item['id']
            assert key not in expected, key
            rel = folder + '/' + (item.get('path') or item['id'] + '/regular.ttf')
            path = APP / rel
            assert path.resolve().is_relative_to((APP / folder).resolve()), rel
            assert checksum(path) == item['sha256'], rel
            if 'bytes' in item:
                assert path.stat().st_size == item['bytes'], rel
            assert item['author'] and item['license'], key
            if folder == 'typefaces':
                assert (path.parent / 'OFL.txt').is_file(), rel
            if item.get('licenseFile'):
                assert (APP / folder / item['licenseFile']).is_file(), rel
            expected[key] = (rel, item['sha256'], item['license'])
    rows = data(APP / 'assets/manifest.json')
    actual = {r['id']: (r['path'], r['sha256'], r['license']) for r in rows}
    assert actual == expected and len(rows) == len(expected), 'Run python app/tools/unify_manifest.py'
    grade = WEB / 'grade04'
    tables = data(grade / 'manifest.json')
    assert checksum(grade / 'tables.bin') == tables['tablesSha256']
    for look in tables['looks']:
        file = grade / look['file']
        assert checksum(file) == look['sha256'], file
        with zipfile.ZipFile(grade / ('RedCon-' + look['pack'] + '.zip')) as archive:
            assert archive.read(file.name) == file.read_bytes(), file
            assert archive.read('LICENSE.txt')
    print(f'Checked {len(actual)} catalog entries and {len(tables["looks"])} LUTs')


def projects():
    import app
    import sample_projects
    with tempfile.TemporaryDirectory() as directory:
        state = app.State(directory)
        try:
            for route in sample_projects.ROUTES:
                with sample_projects.open_example(route) as stream:
                    project = state.unpack(stream)
                saved = state.pack(project)
                again = state.unpack(saved)
                assert all(again[k] == v for k, v in project.items()), route
        finally:
            state.pool.shutdown()
    print('All bundled examples imported and saved')


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run checks without -O')
    code()
    catalog()
    projects()
