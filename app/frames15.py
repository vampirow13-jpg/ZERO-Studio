"""Exact decoded timeline stills. No on-disk thumbnail accumulation."""
import functools,threading,subprocess,re,os
from pathlib import Path
_slots=threading.BoundedSemaphore(2)
@functools.lru_cache(maxsize=160)
def frame(ff,src,stamp,ms):
    with _slots:
        args=[ff,'-nostdin','-v','error','-threads','2','-filter_threads','1','-protocol_whitelist','file,pipe','-ss',f'{ms/1000:.3f}','-i',src,'-map','0:v:0','-an','-frames:v','1','-vf','scale=320:180:force_original_aspect_ratio=increase,crop=320:180','-q:v','4','-c:v','mjpeg','-threads','1','-f','image2pipe','pipe:1']
        return subprocess.run(args,capture_output=True,timeout=12,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)).stdout
@functools.lru_cache(maxsize=160)
def frame_rate(exe,src,stamp):
    from fractions import Fraction
    try:
        probe=subprocess.run([exe,'-v','error','-protocol_whitelist','file,pipe','-select_streams','v:0','-show_entries','stream=avg_frame_rate','-of','csv=p=0',str(src)],capture_output=True,timeout=8,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        fps=float(Fraction(probe.stdout.decode('ascii').strip()))
        if 1<=fps<=240:return fps
    except (ValueError,ZeroDivisionError,subprocess.TimeoutExpired):pass
    return 0

def handle(h,key,q,state,body,binary,validate):
    if h.command!='GET' or key!='/api/zero/still15':return False
    ident=q['id'][0];ms=int(q['ms'][0])
    if not re.fullmatch('[0-9a-f]{64}',ident) or not 0<=ms<604800000:raise ValueError('Invalid timestamp or asset')
    src=state.paths[ident]
    if q.get('rate17')==['1']:
        fps=frame_rate(binary('ffprobe'),src,Path(src).stat().st_mtime_ns)
        h.sendb(str(fps).encode('ascii'));return True
    if q.get('full')==['1']:
        with _slots:
            cmd=[binary('ffmpeg'),'-nostdin','-v','error','-threads','2','-filter_threads','1','-protocol_whitelist','file,pipe','-ss',f'{ms/1000:.6f}','-i',str(src),'-map','0:v:0','-an','-frames:v','1','-pix_fmt','rgb24','-c:v','png','-threads','2','-f','image2pipe','pipe:1']
            data=subprocess.run(cmd,capture_output=True,timeout=45,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)).stdout
            if not data:raise ValueError('Кадр недоступен')
            h.sendb(data,'image/png');return True
    data=frame(binary('ffmpeg'),str(src),Path(src).stat().st_mtime_ns,ms)
    h.sendb(data,'image/jpeg',200 if data else 404);return True
