"""Exercise the real local library API in a disposable profile."""
import argparse
import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
import app
import engine
import model05


def render(project, directory, output):
    state = app.State(directory)
    try:
        opts = dict(width=640, height=360, fps=24, start=0, end=2000)
        engine.render(project, state.paths, opts, str(output), ffmpeg=app.binary('ffmpeg'))
        result = subprocess.check_output([
            app.binary('ffprobe'), '-v', 'error', '-show_entries',
            'stream=codec_type,codec_name,duration,nb_frames,width,height', '-of', 'json', str(output),
        ])
        streams = {s['codec_type']: s for s in json.loads(result)['streams']}
        video, audio = streams['video'], streams['audio']
        assert (video['codec_name'], video['width'], video['height']) == ('h264', 640, 360)
        assert int(video['nb_frames']) == 48 and audio['codec_name'] == 'aac'
        assert all(abs(float(s['duration']) - 2) < .05 for s in (video, audio))
        print('Export verified: 48 frames, H.264 + AAC')
    finally:
        state.pool.shutdown()


def run(output=None):
    if output and output.exists():
        raise FileExistsError(output)
    env = {k: v for k, v in os.environ.items() if not k.startswith('ZERO05_')}
    with tempfile.TemporaryDirectory(prefix='zero-catalog-') as tmp, subprocess.Popen(
        [sys.executable, '-B', '-X', 'utf8', '-u', str(APP / 'app.py'),
         '--no-browser', '--port', '0', '--profile', tmp],
        stdout=subprocess.PIPE, env=env, encoding='utf-8',
    ) as server:
        try:
            base = server.stdout.readline().strip()
            assert base.startswith('http://127.0.0.1:')
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

            def get(path, data=None):
                with opener.open(base + path, data=data, timeout=30) as response:
                    return response.read()

            def api(path, data=None):
                return json.loads(get(path, data))

            def check(row):
                raw = get('/api/studio/item/' + row['id'])
                assert len(raw) == row['bytes'], row['id']
                assert hashlib.sha256(raw).hexdigest() == row['sha256'], row['id']
                if row['licenseFile']:
                    assert (APP / 'studio_content' / row['licenseFile']).is_file()
                else:
                    assert row['license'] == 'Original'
                if row['category'] == 'sfx':
                    with wave.open(io.BytesIO(raw)) as wav:
                        assert wav.getsampwidth() in (2, 3) and wav.getframerate() == row['sampleRate']
                        assert wav.getnchannels() == row['channels']
                        duration = wav.getnframes() / wav.getframerate()
                        assert abs(duration - row['duration']) <= .002, row['id']
                else:
                    assert raw.startswith(b'\x89PNG\r\n\x1a\n'), row['id']

            rows = api('/api/studio/catalog')
            assert rows == json.loads((APP / 'studio_content/catalog.json').read_text('utf-8'))
            assert len({r['id'] for r in rows}) == len(rows) > 300
            with ThreadPoolExecutor(4) as pool:
                list(pool.map(check, rows))
            for kind in ('sticker', 'sfx'):
                row = next(r for r in rows if r['category'] == kind)
                asset = api('/api/studio/item/' + row['id'], b'{}')['asset']
                assert asset['id'] == row['sha256']
                assert get('/media/' + asset['id']) == (APP / 'studio_content' / row['path']).read_bytes()
            for doc in ('manual', 'licenses'):
                assert api('/api/zero/settings/' + doc)['text'].strip()
            for route in ('/api/demo/northern', '/api/demo/practice04', '/api/demo', '/api/demo/zero'):
                project = api(route)
                assert project['clips'] and project['assets']
                for asset in project['assets']:
                    assert hashlib.sha256(get('/media/' + asset['id'])).hexdigest() == asset['id']
                saved = get('/api/save', json.dumps(project).encode('utf-8'))
                reopened = api('/api/open', saved)
                # Older RedCon projects gain native sequence and frame-rate defaults.
                assert model05.encode(reopened) == model05.encode(project), route
                assert all(reopened[k] == v for k, v in project.items()), route
                second = get('/api/save', json.dumps(reopened).encode('utf-8'))
                assert api('/api/open', second) == reopened, route
            print(f'{len(rows)} assets, import, help, four demos and project round trips OK')
            if output:
                render(project, tmp, output.resolve())
        finally:
            server.terminate()
            server.wait(timeout=20)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--render', type=Path, help='Write a short test export to a new MP4 file')
    run(parser.parse_args().render)
