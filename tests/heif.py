"""Exercise the HEIF worker in a new interpreter, including Unicode paths."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image
import pillow_heif

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix="zero-heif-") as temp:
    source = Path(temp) / "кадр тест.heic"
    dest = source.with_suffix(".png")
    expected = (35, 170, 124)
    picture = Image.new("RGB", (64, 48), expected)
    pillow_heif.from_pillow(picture).save(source, quality=90)
    subprocess.run(
        [sys.executable, "-B", str(root / "app/heif06.py"), str(source), str(dest)],
        check=True,
        timeout=30,
    )
    with Image.open(dest) as result:
        assert result.size == picture.size
        pixel = result.convert("RGB").getpixel((32, 24))
        assert max(abs(a - b) for a, b in zip(expected, pixel)) < 7
print("HEIF import OK")
