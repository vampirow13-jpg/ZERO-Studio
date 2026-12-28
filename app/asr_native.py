"""Offline whisper.cpp v1.8.2 CPU worker for the packaged macOS universal dylib.
Runs in a disposable subprocess to allow cancellation. LP64 ABI (Darwin arm64/x86_64).
"""
import argparse,array,ctypes as c, json,os,pathlib,struct,sys,wave
I=c.c_int;B=c.c_bool;F=c.c_float;P=c.c_void_p;S=c.c_char_p;Z=c.c_size_t;L=c.c_int64
def fld(t,names):return [(k,t) for k in names.split()]
class Heads(c.Structure): _fields_=[('n',Z),('p',P)]
class Context(c.Structure):
 _fields_=fld(B,'use_gpu flash_attn')+fld(I,'gpu_device')+fld(B,'dtw_token_timestamps')+fld(I,'dtw_aheads_preset dtw_n_top')+[('dtw_aheads',Heads),('dtw_mem_size',Z)]
class VAD(c.Structure): _fields_=[('threshold',F),('speech',I),('silence',I),('max',F),('pad',I),('overlap',F)]
class Params(c.Structure):
 _fields_=fld(I,'strategy n_threads n_max_text_ctx offset_ms duration_ms')+fld(B,'translate no_context no_timestamps single_segment print_special print_progress print_realtime print_timestamps token_timestamps')+fld(F,'thold_pt thold_ptsum')+fld(I,'max_len')+fld(B,'split_on_word')+fld(I,'max_tokens')+fld(B,'debug_mode')+fld(I,'audio_ctx')+fld(B,'tdrz_enable')+fld(S,'suppress_regex initial_prompt')+fld(B,'carry_initial_prompt')+fld(P,'prompt_tokens')+fld(I,'prompt_n_tokens')+fld(S,'language')+fld(B,'detect_language suppress_blank suppress_nst')+fld(F,'temperature max_initial_ts length_penalty temperature_inc entropy_thold logprob_thold no_speech_thold')+fld(I,'best_of beam_size')+fld(F,'patience')+fld(P,'newseg newseg_userdata progress progress_userdata encoder encoder_userdata abort abort_userdata logits logits_userdata grammar_rules')+fld(Z,'n_grammar_rules i_start_rule')+fld(F,'grammar_penalty')+fld(B,'vad')+fld(S,'vad_model_path')+[('vad_params',VAD)]
class Token(c.Structure): _fields_=fld(I,'id tid')+fld(F,'p plog pt ptsum')+fld(L,'t0 t1 t_dtw')+fld(F,'vlen')
def main():
 if not (sys.byteorder=='little' and c.sizeof(P)==8):raise RuntimeError('Unsupported ASR ABI')
 ap=argparse.ArgumentParser(add_help=False)
 for a in ['-m','-l','-t','-f','-of','-ml','--vad-model']:ap.add_argument(a)
 for a in ['-ojf','-pp','-sow','-ng','--vad']:ap.add_argument(a,action='store_true')
 a=ap.parse_args()
 library=os.environ.get('REDCON_WHISPER_FRAMEWORK') or str(pathlib.Path(__file__).resolve().parent/'asr-bin'/'whisper')
 lib=c.CDLL(library)
 def fn(name,rest,*args):
  f=getattr(lib,name);f.restype=rest;f.argtypes=list(args);return f
 if fn('whisper_version',S)()!=b'1.8.2':raise RuntimeError('Unexpected whisper.cpp ABI; 1.8.2 required')
 cp=fn('whisper_context_default_params',Context)();cp.use_gpu=False
 ctx=fn('whisper_init_from_file_with_params',P,S,Context)(os.fsencode(a.m),cp)
 if not ctx:raise RuntimeError('Model initialization failed')
 try:
  params=fn('whisper_full_default_params',Params,I)(1)
  params.n_threads=int(a.t);params.no_context=True;params.language=a.l.encode();params.print_progress=False;params.print_realtime=False
  params.token_timestamps=True;params.max_len=int(a.ml or 0);params.split_on_word=bool(a.sow)
  if a.vad:params.vad=True;params.vad_model_path=os.fsencode(a.vad_model)
  callback=c.CFUNCTYPE(None,P,P,I,P)(lambda _a,_b,n,_d:print('progress = %d%%'%n,file=sys.stderr,flush=True));params.progress=c.cast(callback,P)
  with wave.open(a.f,'rb') as f:
   assert f.getframerate()==16000 and f.getsampwidth()==2 and f.getnchannels()==1
   raw=array.array('h');raw.frombytes(f.readframes(f.getnframes()))
  pcm=array.array('f',(v/32768 for v in raw));del raw
  addr=(F*len(pcm)).from_buffer(pcm)
  if fn('whisper_full',I,P,Params,c.POINTER(F),I)(ctx,params,addr,len(pcm))!=0: raise RuntimeError('Whisper inference failed')
  segments=[];lang=fn('whisper_lang_str',S,I)(fn('whisper_full_lang_id',I,P)(ctx)).decode()
  count=fn('whisper_full_n_segments',I,P)(ctx);start=fn('whisper_full_get_segment_t0',L,P,I);end=fn('whisper_full_get_segment_t1',L,P,I);txt=fn('whisper_full_get_segment_text',S,P,I)
  nt=fn('whisper_full_n_tokens',I,P,I);tt=fn('whisper_full_get_token_text',S,P,I,I);td=fn('whisper_full_get_token_data',Token,P,I,I)
  for i in range(count):
   toks=[]
   for j in range(nt(ctx,i)):
    d=td(ctx,i,j);s=tt(ctx,i,j)
    if s:toks.append({'text':s.decode('utf-8','replace'),'offsets':{'from':d.t0*10,'to':d.t1*10}})
   segments.append({'text':txt(ctx,i).decode(),'offsets':{'from':10*start(ctx,i),'to':10*end(ctx,i)},'tokens':toks})
  pathlib.Path(a.of+'.json').write_text(json.dumps({'result':{'language':lang},'transcription':segments},ensure_ascii=False),encoding='utf-8')
 finally:fn('whisper_free',None,P)(ctx)
if __name__=='__main__':main()
