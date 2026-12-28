"""Prepare the educational ZERO project, retaining the original Apollo/media credits and WAV sources."""
import argparse,json,tempfile,sys,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from app import State
from sample_projects import open_example
import engine
def make():
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path,required=True);ap.add_argument('--film',type=Path);args=ap.parse_args()
 with tempfile.TemporaryDirectory(prefix='ZERO demo ') as d:
  st=State(d);p=st.unpack(open_example('/api/demo/practice04'))
  p['name']='Орбита · Сигнал с Луны';p['description']='Учебный монтаж ZERO. Вложенный финальный титр, три перехода и автоматизация настоящей архивной радиосвязи.'
  ix={c['id']:c for c in p['clips']};ix['headline']['text']='Орбита';ix['earth-note']['text']='02   /   ЗЕМЛЯ С ЛУННОЙ ОРБИТЫ';tail=ix['eagle-note'];t=tail['start'];dur=tail['duration']
  a={**tail,'start':0,'duration':1208.3333333333333,'text':'04   /   ВОЗВРАЩЕНИЕ'}
  b={**tail,'id':'zero-signal-title','start':1208.3333333333333,'duration':dur-1208.3333333333333,'text':'СИГНАЛ ПРИНЯТ'}
  seq='radio-coda';tr=next(x for x in p['tracks'] if x['id']=='t1')
  p['sequences']=[dict(id=seq,name='Финал · два титра',tracks=[tr.copy()],clips=[a,b],markers=[],captions=[])]
  p['clips'][p['clips'].index(tail)]=dict(id='open-final-titles',track='t1',start=t,duration=dur,sequenceId=seq,name='Финал · два титра',originalExtent05=dur,in_=0,nestedOrder05=[a['id'],b['id']]);p['clips'][p['clips'].index(next(c for c in p['clips'] if c['id']=='open-final-titles'))].pop('in_')
  ix['comms']['volume']=0;ix['comms']['audio05']=dict(enabled=True,gainDb=0,fadeInMs=100,fadeOutMs=280,highDb=1.5,compRatio=2.4,thresholdDb=-20,gainKeys=[dict(t=0,db=-3),dict(t=720,db=0),dict(t=4340,db=0),dict(t=5300,db=-4)])
  p['master']={'audio05':{'enabled':True,'limitDb':-1.5}}
  p['markers']=[dict(id='learning-a',t=3000,name='01 · Переход к Земле',color='#48d1ba'),dict(id='learning-b',t=4300,name='02 · Радиосвязь: линия громкости',color='#efbb73'),dict(id='learning-c',t=8750,name='03 · Двойной щелчок по составному титру',color='#b19af7')]
  shutil.copy(st.pack(p),args.output);check=st.unpack(args.output);assert len(check['clips'])==13 and len(check['sequences'][0]['clips'])==2 and check['clips'][-1]['id']==p['clips'][-1]['id']
  if args.film:
   engine.render(check,st.paths,dict(format='mp4',width=1280,height=720,fps=24),str(args.film))
   probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(args.film)]));video,audio=probe['streams'];assert video['nb_frames']=='276' and video['duration']=='11.500000' and audio['duration']=='11.500000',probe
   print(json.dumps(dict(video=video['codec_name'],frames=video['nb_frames'],size=[video['width'],video['height']],audio=audio['codec_name'],seconds=audio['duration'],assets=len(check['assets']),rootClips=len(check['clips']),nestedTitles=2),ensure_ascii=False))
if __name__=='__main__':make()
