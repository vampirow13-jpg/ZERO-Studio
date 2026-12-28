"""Check locally registered source bytes, and prepare a short-lived content-ID-only relink scan."""
import json,re,time,uuid
from pathlib import Path
ID=re.compile(r'[a-f0-9]{64}\Z')
def handle(h,key,q,state,body,binary,validate):
 if h.command!='POST' or key not in ('/api/zero/media/presence','/api/zero/media/relink'):return False
 inp=json.loads(body);ids=inp.get('ids',[])
 if not isinstance(ids,list) or len(ids)>5000 or any(not isinstance(x,str) or not ID.fullmatch(x) for x in ids):raise ValueError('Некорректный список исходников')
 with state.lock:
  missing=[i for i in dict.fromkeys(ids) if not state.paths.get(i) or not Path(state.paths[i]).is_file()]
  out={'missing':missing}
  if key.endswith('/relink'):
   now=time.monotonic();recent={k:v for k,v in getattr(state,'relink05',{}).items() if v[0]>now}
   if len(recent)>=12:recent.pop(next(iter(recent)))
   tok=uuid.uuid4().hex;recent[tok]=(now+1800,set(missing));state.relink05=recent;out['token']=tok
 h.sendb(json.dumps(out).encode());return True
def wanted(state,token,digest):
 with state.lock:
  v=getattr(state,'relink05',{}).get(token)
  if v is None or v[0]<time.monotonic():raise ValueError('Срок поиска вышел. Выберите папку заново.')
  return digest in v[1]
