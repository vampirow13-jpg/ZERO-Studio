"""Test title layout with the same fonts used in the exported video."""
from pathlib import Path
import json, subprocess, sys, tempfile

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root / 'app'))
from text05 import label,key

with tempfile.TemporaryDirectory() as temp:
    result = Path(temp) / 'layouts.json'
    subprocess.run(['node', str(root / 'tests/templates.test.cjs'), str(result)], check=True)
    sets = json.loads(result.read_text(encoding='utf-8'))

errors=[]
for it in sets:
 w,h=it['w'],it['h'];boxes=[]
 for c in it['labels']:
  im,art,groups,ref=label(*key(c,w,h))
  ww,hh=im.width/ref,im.height/ref
  x=w*(.5+c['x']);y=h*(.5+c['y'])
  if x-ww/2 < 0 or x+ww/2>w or y-hh/2<0 or y+hh/2>h or len(groups['line'])!=len(c['text'].splitlines()):
   errors.append([it['id'],w,h,c['role20'],'bounds',ww,hh,x,y])
  if boxes and y-hh/2<boxes[-1]:
   errors.append([it['id'],w,h,c['role20'],'collision',y-hh/2,boxes[-1]])
  boxes.append(y+hh/2)
print('checked',len(sets)*3,'boxes, errors:',len(errors));print(errors[:6])
assert not errors
