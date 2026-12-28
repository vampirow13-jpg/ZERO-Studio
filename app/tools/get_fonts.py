"""Fetch unmodified font families at a pinned google/fonts commit; verify OFL + Cyrillic."""
import hashlib,io,json,re,urllib.request,urllib.parse,concurrent.futures
from pathlib import Path
from fontTools.ttLib import TTFont
rev='ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9';base='https://raw.githubusercontent.com/google/fonts/'+rev+'/ofl/'
families='alegreya alegreyasans andika arimo arsenal badscript bellota bellotatext caveat commissionner comfortaa cormorant cormorantgaramond cousins exo2 fira sans firasans firacode geologica golostext ibmplexsans ibmplexserif ibmplexmono inter jost kurale ledger literata lobster manrope marmelad merriweather montserrat mulish neutralsans notosans notoserif nunito onest opensans oswald overpass philosopher playfairdisplay poiretone pressstart2p ptmono ptsans ptserif raleway robotocondensed robotoslab rubik ruslan display ruslandisplay russ oone russoone scada seymourone stalinistone tinos ubuntu ubuntumono vollkorn yanonekaffeesatz yesevaone'.split()
out=Path(__file__).resolve().parents[1]/'typefaces';out.mkdir(exist_ok=True)
chars=set(ord(c) for c in 'AaZzЁё'+''.join(chr(x) for x in range(0x410,0x450)))
def get(url):return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'RedCon-Font-Acquisition/0.2'}),timeout=18).read()
def family(k):
 try:
  meta=get(base+k+'/METADATA.pb').decode();ofl=get(base+k+'/OFL.txt')
  if b'SIL OPEN FONT LICENSE' not in ofl or 'license: "OFL"' not in meta:return
  files=re.findall(r'filename: "([^"]+\.ttf)"',meta);files=sorted(files,key=lambda n:(bool('Italic' in n),not bool('Regular' in n or '[' in n),len(n)))
  n=files[0];url=base+k+'/'+urllib.parse.quote(n);b=get(url);font=TTFont(io.BytesIO(b))
  if not chars.issubset(font.getBestCmap()):return
  title=font['name'].getDebugName(16) or font['name'].getDebugName(1) or k
  return k,title,b,ofl,url,n
 except Exception:return
rows=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 for x in pool.map(family,dict.fromkeys(families)):
  if x and len(rows)<30:
   k,name,b,ofl,url,n=x;d=out/k;d.mkdir(exist_ok=True);(d/'regular.ttf').write_bytes(b);(d/'OFL.txt').write_bytes(ofl);rows.append(dict(id=k,name=name,author=ofl.decode('utf-8-sig').splitlines()[0],originalName=n,url=url,license='OFL-1.1',sha256=hashlib.sha256(b).hexdigest()));(out/'manifest.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));print(k,name,flush=True)
print('families',len(rows),flush=True)
