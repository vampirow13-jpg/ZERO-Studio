from pathlib import Path
import sys,json,string
ROOT_DIR=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT_DIR/'app'))
from text05 import ImageFont,ROOT,FACES
alphabet=string.printable[:95]+'Ёё' + ''.join(chr(i) for i in range(1040,1104))+'«»–—…№•’“”їієґЇІЄҐ'
table={}
for face in 'playfairdisplay manrope cormorantgaramond golostext ibmplexmono unbounded oswald kurale russoone caveat montserrat'.split():
 assert face in FACES,face
 font=ImageFont.truetype(str(ROOT/'typefaces'/face/'regular.ttf'),256)
 table[face]={ch:round(font.getlength(ch)/256,4) for ch in alphabet}
f=ROOT_DIR/'app/web/story-layout20.js'
s=f.read_text('utf-8-sig')
lines=s.splitlines(keepends=True)
index,=[i for i,line in enumerate(lines) if line.startswith(' const widths=')]
lines[index]=' const widths='+json.dumps(table,ensure_ascii=False,separators=(',',':'))+';\n'
f.write_text(''.join(lines),encoding='utf8',newline='\n')
