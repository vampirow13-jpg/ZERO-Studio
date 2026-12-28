"""Decode the primary HEIF image into an ordinary lossless editor asset."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parent
sys.path[:0]=[str(root/'vendor_heif06'),str(root/'vendor_text05')]
import pillow_heif

def convert(src,dst):
    picture=pillow_heif.open_heif(src,convert_hdr_to_8bit=True)
    w,h=picture.size
    if not (0<w*h<=80000000):raise ValueError('Image size exceeds 80 MP')
    picture.to_pillow().convert('RGBA').save(dst,'PNG')
if __name__=='__main__':convert(sys.argv[1],sys.argv[2])
