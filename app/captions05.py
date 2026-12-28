"""Offline caption layout and monotone script alignment (word anchors from actual Whisper inference)."""
import bisect,difflib,json,re,math
def norm(s):return re.sub(r'[^\w]+','',str(s).casefold().replace('ё','е'))
def rowwords(row):
    text=str(row['text']);a=float(row['start']);b=float(row['end']);ws=list(re.finditer(r'\S+',text))
    if not 0<=a<b<=86400000 or not ws:return []
    orig=row.get('words05') or []
    if orig and [norm(w.get('text','')) for w in orig]==[norm(m.group()) for m in ws]:
        return [dict(text=m.group(),start=max(a,min(b,float(w['start']))),end=max(a,min(b,float(w['end'])))) for m,w in zip(ws,orig)]
    toks=row.get('tokens') or [];t=''.join(str(v.get('text','')) for v in toks)
    folded=lambda s:''.join(c for c in s.casefold() if not c.isspace())
    textnorm=folded(text);toknorm=folded(t);total=len(textnorm)
    if not total:return []
    # Whisper tokens are BPE, not words. Place their boundary anchors on the recognized
    # transcript and interpolate only missing positions; never infer timing from the reference.
    edge={0:a,total:b}
    if toks and toknorm==textnorm:
        i=0
        for j in toks:
            n=len(folded(str(j.get('text',''))))
            if n:
                lo=max(a,min(b,float(j['start'])));hi=max(lo,min(b,float(j['end'])));edge[i]=lo;edge[i+n]=hi;i+=n
    keys=sorted(edge)
    def lookup(i):
        j=bisect.bisect_left(keys,i)
        if j<len(keys) and keys[j]==i:return edge[i]
        l,r=keys[j-1:j+1];return edge[l]+(edge[r]-edge[l])*(i-l)/(r-l)
    i=0;out=[];last=a
    for m in ws:
        size=len(folded(m.group()));s=max(last,lookup(i));e=max(s,lookup(i+size));i+=size
        out.append(dict(start=round(s,3),end=round(e,3),text=m.group()));last=e
    return out
def layout(r):
    rows=r.get('rows',[]);code=r.get('language','ru')
    if code not in ('ru','en') or not isinstance(rows,list) or len(rows)>30000:raise ValueError('Некорректный язык или набор строк')
    limit=int(r.get('chars',36));lines=int(r.get('lines',2))
    if not 10<=limit<=80 or lines not in (1,2):raise ValueError('От 10 до 80 символов; одна или две строки')
    words=[w for row in sorted(rows,key=lambda x:x['start']) for w in rowwords(row) if w['end']>w['start']]
    if not words:return dict(rows=[],matched=0,scriptWords=0)
    script=str(r.get('script') or '').strip();matched=0;sw=script.split()
    if sw:
        if len(sw)>12000 or len(words)>12000:raise ValueError('Выравнивайте текст постепенно: максимум 12 000 слов за раз')
        source=[norm(w['text']) for w in words];targets=[norm(w) for w in sw]
        matcher=difflib.SequenceMatcher(None,source,targets,autojunk=len(words)>1000);anch={}
        for x,y,l in matcher.get_matching_blocks():
            for k in range(l):anch[y+k]=words[x+k]
        matched=len(anch)
        if matched<min(2,len(sw)) or matched/len(sw)<.25:raise ValueError('Недостаточно совпадений речи и сценария: проверьте язык и диапазон')
        mapped=[];idx=0
        while idx<len(sw):
            if idx in anch:mapped.append({**anch[idx],'text':sw[idx]});idx+=1;continue
            k=idx
            while idx<len(sw) and idx not in anch:idx+=1
            start=mapped[-1]['end'] if mapped else words[0]['start'];end=anch[idx]['start'] if idx in anch else words[-1]['end']
            # Corrections between consecutive known words may meet at the same time.
            # Borrow within the neighbouring word rather than creating a zero-length cue.
            if end-start < (idx-k):
                if idx in anch:
                    end=(anch[idx]['end']+anch[idx]['start'])/2;anch[idx]={**anch[idx],'start':end}
                elif mapped:
                    start=(mapped[-1]['start']+mapped[-1]['end'])/2;mapped[-1]['end']=start
            if end<=start:raise ValueError('Слишком мало звука для промежуточного текста')
            n=sum(max(1,len(s)) for s in sw[k:idx]);cur=start
            for s in sw[k:idx]:
                t=cur+(end-start)*max(1,len(s))/n;mapped.append(dict(text=s,start=round(cur,3),end=round(t,3)));cur=t
        words=mapped
    cues=[];block=[];ln='';done=[]
    def flush():
        if block:cues.append(dict(start=block[0]['start'],end=block[-1]['end'],text='\n'.join(done+([ln] if ln else [])),words05=list(block)))
    for w in words:
        if block and w['start']-block[-1]['end']>700:
            flush();block=[];done=[];ln=''
        s=w['text']
        if len(s)>limit:
            # Single long URLs/words keep their spelling; split by visible code point.
            if block:flush();block=[];done=[];ln=''
            chunks=[s[j:j+limit] for j in range(0,len(s),limit)]
            for k in range(0,len(chunks),lines):
                group=chunks[k:k+lines];lo=w['start']+(w['end']-w['start'])*min(len(s),k*limit)/len(s);hi=w['start']+(w['end']-w['start'])*min(len(s),(k+len(group))*limit)/len(s)
                cues.append(dict(start=lo,end=hi,text='\n'.join(group),words05=[dict(start=lo,end=hi,text=''.join(group))]))
            continue
        if ln and len(ln)+1+len(s)>limit:
            if len(done)+1>=lines:flush();block=[];done=[]
            else:done.append(ln)
            ln=''
        ln=(ln+' '+s).strip();block.append(w)
    flush();return dict(rows=cues,matched=matched,scriptWords=len(sw))
def handle(h,key,q,state,body,binary,validate):
    if h.command=='POST' and key=='/api/zero/caption/layout':
        h.sendb(json.dumps(layout(json.loads(body)),ensure_ascii=False).encode());return True
    return False
