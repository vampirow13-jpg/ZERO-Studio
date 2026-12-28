#!/usr/bin/env python3
"""Rebuild a portable practice edit using only already-shipped media. FFprobe required."""
from pathlib import Path
import tempfile,sys,json,shutil
BASE=Path(__file__).resolve().parents[1];sys.path.insert(0,str(BASE))
from app import State
from sample_projects import open_example
def main():
    with tempfile.TemporaryDirectory() as td:
        s=State(td);p=s.unpack(open_example('/api/demo'));by={c['id']:c for c in p['clips']}
        p['name']='Орбита · Практикум 0.4'
        p['description']='Учебный монтаж архивного материала NASA: переходы между планами, градация цвета, медленное движение и отдельная шина звукового дизайна. Добавленные свисты и акценты являются синтетическим оформлением, не звуком космического полёта.'
        a,b,c,d=[by['shot-'+i] for i in ['liftoff','earth','foot','eagle']]
        a['duration']=3500
        for n,start,dur,prev,kind in [(b,3000,3000,a,'fade'),(c,5500,3000,b,'p04-stairs'),(d,8000,3500,c,'fade')]:
            n.update(start=start,duration=dur,join=dict(leftId=prev['id'],kind=kind,duration=500))
        b.update(color04=dict(enabled=True,exposure=.12,contrast=1.05,saturation=1.07,temperature=0,tint=0,strength=.56,lut='alpine'),motion04=dict(enabled=True,keys=[dict(t=0,x=0,y=0,scale=1,angle=0,opacity=1),dict(t=3000,x=.012,y=0,scale=1.055,angle=0,opacity=1)]))
        d.update(color04=dict(enabled=True,exposure=0,contrast=1.01,saturation=1,temperature=0,tint=0,strength=.42,lut='silver'))
        by['opening-plate']['duration']=3000;by['headline']['duration']=3000
        p['markers']=[dict(id='w'+str(i),t=t,name=name) for i,(t,name) in enumerate([(3000,'Растворение / цвет Alpine'),(5500,'Ступени / звуковой акцент'),(8000,'Возвращение / цвет Silver')])]
        rack=dict(enabled=True,room='room',space=.19,low=-1.5,high=-2)
        p['tracks'].append(dict(id='fx04',name='Оформление · FX',kind='audio',hidden=False,muted=False,locked=False,audio04=rack))
        catalog={a['id']:a for a in json.loads((BASE/'studio_content/catalog.json').read_text())}
        for i,(key,st,gain) in enumerate([('wyz-whoosh-medium-soft',2780,-16),('wyz-impact-deep-soft',5580,-20),('wyz-shimmer-short-soft',8025,-18)]):
            r=catalog[key];path=BASE/'studio_content'/r['path'];temp=s.tmp/(key+'.wav');shutil.copyfile(path,temp)
            asset=s.upload(temp,r['title']+'.wav',r['sha256']); asset['credit']={k:r[k] for k in ('author','license','source','upstreamPath','origin') if k in r};p['assets'].append(asset)
            p['clips'].append(dict(id='art-sound-'+str(i),track='fx04',asset=asset['id'],start=st,duration=asset['duration'],volume=gain,fadeIn=5,fadeOut=30,**{'in':0}))
        out=BASE/'practice04.redcon.zip';shutil.copyfile(s.pack(p),out)
        with tempfile.TemporaryDirectory() as alt: assert State(alt).unpack(out)==p
        print(out,len(p['assets']),'assets,',len(p['tracks']),'tracks,',len(p['clips']),'clips')
if __name__=='__main__':main()
