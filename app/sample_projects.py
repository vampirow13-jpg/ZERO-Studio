"""Expose bundled examples to the regular project importer, without a build step."""
import io
import json
import re
import zipfile
from pathlib import Path

EXAMPLES = Path(__file__).resolve().parents[1] / 'examples'
ROUTES = {
    '/api/demo': 'studio-demo',
    '/api/demo/zero': 'orbit',
    '/api/demo/practice04': 'practice04',
    '/api/demo/northern': 'demo',
}


def open_example(route):
    # Files are selected by the shipped manifest, never a path from the renderer.
    folder = EXAMPLES / ROUTES[route]
    stream = io.BytesIO()
    entries = json.loads((folder / 'files.json').read_text(encoding='utf-8'))
    with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_STORED) as archive:
        for entry in entries:
            if entry in ('project.zero', 'project.redcon'):
                source = folder / (entry + '.json')
            elif re.fullmatch(r'media/[0-9a-f]{64}\.(mp4|jpg|png|wav)', entry):
                source = EXAMPLES / entry
            elif re.fullmatch(r'CREDITS/[\w.-]+\.(txt|json)', entry):
                source = folder / entry
            else:
                raise ValueError(f'Неизвестный файл учебного проекта: {entry}')
            archive.write(source, entry)
    stream.seek(0)
    return stream
