"""RedCon Recovery · deterministic local SDR timeline composition using FFmpeg."""
import math
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
from pathlib import Path

MAX_MS = 8 * 3600 * 1000
FORMATS = ("mp4","webm","gif","mov","png","wav","flac","mp3","jpeg","webp","aac")
AUDIO_ONLY = {"mp3","wav","flac","aac"}
STILL = {"png","jpeg","webp"}
FILTERS = {
    "warm":"colorbalance=rs=0.06:gs=0.015:bs=-0.045",
    "cool":"colorbalance=rs=-0.04:bs=0.07",
    "mono":"hue=s=0", "grayscale":"hue=s=0", "bw":"hue=s=0",
    "sepia":"colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131",
    "vivid":"eq=saturation=1.35:contrast=1.08"
}
EFFECTS = {"sharpen":"unsharp=5:5:0.8:5:5:0", "blur":"gblur=sigma=2", "vignette":"vignette=PI/5"}
import looks
import audiofx
import audio04
import dsp05
import studio_fx
import pack04
import visual05
import color04
import studio_joins
import motion04
import transform05
def num(v,d,lo,hi):
    try: x=float(v)
    except (ValueError,TypeError): return d
    return max(lo,min(hi,x)) if math.isfinite(x) else d
def sec(ms): return f"{ms/1000:.9f}"
def color(v,d):
    return "0x"+v[1:] if isinstance(v,str) and re.fullmatch(r'#[a-fA-F0-9]{6}',v) else d
def xpos(c,key,left):
    """Piecewise linear timeline-local normalized position; hold outside keys."""
    v=num(c.get(key),0,-3,3)
    points = {0:v}
    for k in (c.get('keys') or [])[:96]:
        if isinstance(k,dict) and key in k:
            points[num(k.get('t'),0,0,MAX_MS)] = num(k[key],v,-3,3)
    points=sorted(points.items()); expr=f"{points[0][1]:.8f}"
    for (a,x),(b,y) in zip(points,points[1:]):
        if x!=y:
            expr+=f"+({y-x:.8f})*clip((t+({sec(left)})-({sec(a)}))/({sec(b-a)}),0,1)"
    return expr
def frame_index(ms,fps):
    # Legacy coordinates may be rounded to milliseconds. New coordinates use 240 ticks/ms.
    ideal=ms*fps/1000; nearest=round(ideal)
    return nearest if abs(ms-nearest*1000/fps)<=.500001 else math.ceil(ideal-1e-10)
def frame_count(ms,fps):
    return max(1,frame_index(ms,fps))
def render(project, media, opts, output, onprogress=lambda n:None, cancelled=lambda:False, ffmpeg="ffmpeg"):
    if not isinstance(project,dict) or not isinstance(media,dict): raise ValueError("Invalid project")
    fmt=str(opts.get("format","mp4")).lower()
    if fmt not in FORMATS: raise ValueError("Unsupported export format")
    if any(c.get('sequenceId') for c in project.get('clips',[])):
        from nested05 import flatten
        project=flatten(project)
    clips=project.get('clips',[]); caps=project.get('captions',[])
    if len(clips)>5000 or len(caps)>10000: raise ValueError("Project too large")
    asset={a['id']:a for a in project.get('assets',[]) if isinstance(a,dict) and 'id' in a}
    join_in,join_out=studio_joins.layout(clips,asset)
    outgoing05={c['join']['leftId']:(*join_in[c['id']],c['join']['leftId']) for c in clips if c['id'] in join_in and join_in[c['id']][0] in visual05.J}
    tr={a['id']:(i,a) for i,a in enumerate(project.get('tracks',[])) if isinstance(a,dict) and 'id' in a}
    if not clips and not caps: raise ValueError("Empty timeline")
    full=max([num(c.get('start'),0,0,MAX_MS)+num(c.get('duration'),0,0,MAX_MS) for c in clips]+[num(c.get('end'),0,0,MAX_MS) for c in caps])
    start=num(opts.get('start'),0,0,MAX_MS); end=num(opts.get('end'),full,0,MAX_MS)
    if end<=start or end>MAX_MS: raise ValueError("Invalid export range")
    fps=num(opts.get('fps',project.get('fps')),24,1,120)
    before08,after08=studio_joins.overlays(clips,asset,fps)
    curves20={c['join']['leftId']:c['join'].get('curve20') for c in clips if c.get('id') in before08}
    if fmt in STILL: end=min(end,start+1000/fps)
    dur=end-start; frames=frame_count(dur,fps); samples=max(1,round(dur*48))
    w=int(num(opts.get('width',project.get('width')),1280,16,7680))//2*2
    h=int(num(opts.get('height',project.get('height')),720,16,7680))//2*2
    if w*h>7680*4320: raise ValueError("Output exceeds 8K")
    exe=shutil.which(ffmpeg) or str(Path(ffmpeg).resolve())
    out=str(Path(output).resolve()); audio=fmt not in {"gif",*STILL}; video=fmt not in AUDIO_ONLY
    # Output transform only; media grading, legacy projects and sRGB stills stay intact.
    space=project.get('outputColorSpace05')
    profiled=space in ('srgb','rec709') and fmt in ('mp4','webm','mov')
    with tempfile.TemporaryDirectory(prefix='redcon-render-') as temp:
        p=Path(temp); args=[exe,'-hide_banner','-nostdin','-y','-v','error','-filter_complex_threads','2']
        graph=[]; aud=[]; track_audio={}; vcur='bg'; n=0; text_count=0
        zero_mix=None
        if audio and not opts.get('_zeroDry') and dsp05.used(project):
            report0=onprogress;zero_mix=dsp05.mix(project,media,p,start,end,lambda v:report0(v*.65),cancelled,exe,render)
            onprogress=lambda v:report0(.65+v*.35)
        if video: graph.append(f"color=c={color(project.get('background'),'0x11151a')}:s={w}x{h}:r={fps}:d={frames/fps:.9f},format=yuv444p[bg]")
        def addtext(string,x,y,fs,col,s,e,box=False,face=None,outline15=False):
            nonlocal vcur,text_count
            if not isinstance(string,str) or not string.strip() or s>=e:return
            if len(string)>4096:raise ValueError("Title too long")
            font=p/'font.ttf'; src=Path(__file__).resolve().parent/'fonts/LiberationSans-Regular.ttf'
            if isinstance(face,str) and re.fullmatch(r'[a-z0-9]{1,48}',face):
                f=Path(__file__).resolve().parent/'typefaces'/face/'regular.ttf'
                if f.is_file():src=f;font=p/('font-'+face+'.ttf')
            if not font.exists(): shutil.copyfile(src,font)
            fn=f'title{text_count}.txt'; (p/fn).write_text(string,encoding='utf-8')
            tag=f"txt{text_count}";text_count+=1
            style=(":box=1:boxcolor="+(box if isinstance(box,str) else "black")+"@0.75:boxborderw=4") if box else ":shadowcolor=black@0.75:shadowx=1:shadowy=2"
            if outline15 and not box:style+=f":borderw={max(1,round(fs*.04))}:bordercolor=black@0.84"
            graph.append(f"[{vcur}]drawtext=fontfile={font.name}:textfile={fn}:expansion=none:fontsize={fs}:fontcolor={col}:x='{x}':y='{y}'{style}:enable='gte(t,{sec(s-start)})*lt(t,{sec(e-start)})'[{tag}]");vcur=tag
        # track array is back-to-front, then temporal/insertion order within track
        for j,c in sorted(enumerate(clips),key=lambda row:(tr.get(row[1].get('track'),(0,{}))[0],num(row[1].get('start'),0,0,MAX_MS),row[0])):
            if c.get('enabled') is False:continue
            track=tr.get(c.get('track'),(0,{}))[1]; st=num(c.get('start'),0,0,MAX_MS); cd=num(c.get('duration'),0,0,MAX_MS); en=st+cd
            a=max(st,start); b=min(end,en)
            pre,entrance,enter_frames=before08.get(c.get('id'),(0,None,0))
            post,exit_kind,exit_frames=after08.get(c.get('id'),(0,None,0))
            edge_only=b<=a
            if edge_only:
                if not video or st-pre*1000/fps>=end or en+post*1000/fps<=start:continue
                if st>=end:a,b=st,min(en,st+1000/fps)
                else:a,b=max(st,en-1000/fps),en
            if c.get('kind')=='effect':
                if video and not track.get('hidden'):
                    if isinstance(c.get('weather17'),dict):
                        import weather17
                        vcur=weather17.render(args,graph,j,n,c,p,w,h,fps,st,a,b,start,vcur,exe,cancelled)
                        n+=1
                        continue
                    fx=[*looks.effect_filters(c,p,j),*studio_fx.filters(c),*pack04.filters(c),*visual05.clip_filters(c,a-st),*color04.filters(c,p)]
                    if fx:
                        left,right=frame_index(a-start,fps),frame_index(b-start,fps)
                        if right<=left:continue
                        graph.append(f'[{vcur}]split[base{j}][input{j}]')
                        graph.append(f'[input{j}]trim=start_frame={left}:end_frame={right},setpts=PTS-STARTPTS,format=rgba,'+','.join(fx)+f',format=yuv444p,setpts=PTS-STARTPTS+{left}[adj{j}]')
                        graph.append(f"[base{j}][adj{j}]overlay=format=yuv444:eof_action=pass:enable='gte(t,{(left-.5)/fps:.12f})*lt(t,{(right-.5)/fps:.12f})'[outfx{j}]")
                        vcur=f'outfx{j}'
                continue
            if c.get('kind')=='text' or 'text' in c and not c.get('asset'):
                if video and not track.get('hidden') and isinstance(c.get('text05'),dict):
                    import text05
                    vcur=text05.title_input(args,graph,j,n,c,p,num(project.get('width'),w,16,8192),num(project.get('height'),h,16,8192),w,h,fps,st,a,b,start,vcur,xpos(c,'x',start-st),xpos(c,'y',start-st),exe,cancelled)
                    n+=1
                elif video and not track.get('hidden'):
                    addtext(c.get('text',''),f"(w-tw)/2+w*({xpos(c,'x',start-st)})",f"(h-th)/2+h*({xpos(c,'y',start-st)})",max(4,round(num(c.get('fontSize'),54,4,800)*h/num(project.get('height'),h,16,7680))),color(c.get('color'),'white'),a,b,face=c.get('fontFamily'))
                continue
            speed_cfg=c.get('speed05') or {};proxy=speed_cfg.get('proxy')
            if proxy and proxy not in asset:raise ValueError('В проекте нет расчёта скорости: повторно примените кривую')
            if proxy:
                c={**c,'asset':proxy,'in':speed_cfg.get('offset',0),'speed':1}
            aid=c.get('asset'); ad=asset.get(aid,{})
            kind=ad.get('kind','video'); vis=video and not c.get('audioOnly05') and kind in ('video','image') and not track.get('hidden')
            hear=not edge_only and audio and zero_mix is None and (kind=='audio' or kind=='video' and ad.get('hasAudio',False)) and not track.get('muted') and not c.get('muted') and not c.get('detach05')
            if not(vis or hear): continue
            if n>=256:raise ValueError("At most 256 active clip inputs per export; render in sections.")
            path=media.get(aid)
            if not path or not os.path.isfile(path): raise ValueError("A timeline source is missing")
            # Seek to the required source window with accurate decode. A static image never seeks.
            # Numeric-speed fallback for clips, including detached source audio.
            rate=num(c.get('speed'),1,.1,100) if kind!='image' else 1.0
            seek=num(c.get('in'),0,0,MAX_MS)+(a-st)*rate
            if vis:vcur,n=transform05.background(args,graph,c,ad,path,media,vcur,j,n,w,h,fps,st,a,b,start,rate)
            if vis and ad.get('sticker05'):
                import text05
                original=path;dest=p/('sticker05-'+str(j)+'.mov')
                first=(max(0,math.ceil((a-start)*fps/1000-1e-7)*1000/fps+start-st)+num(c.get('in'),0,0,MAX_MS))
                text05.save_seq(dest,lambda t:text05.sticker_frame(original,t),first,max(1,math.ceil((b-a)*fps/1000)+1),fps,exe,cancelled)
                path=dest;kind='video';seek=0;rate=1
            args+=['-threads','2','-protocol_whitelist','file,pipe']
            # Decode a short lead-in on the output frame grid so that a VFR frame
            # straddling a cut is available on both sides. Audio trims use absolute samples.
            lead=0 if kind=='image' else min(math.ceil(fps*.5),math.floor(seek*fps/(1000*rate)+1e-6))
            origin=max(0,seek-lead*1000*rate/fps)
            if kind=='image': args+=['-loop','1','-framerate',str(fps)]
            elif origin>.00001: args+=['-ss',sec(origin)]
            args+=['-t',sec((b-a)*rate+seek-origin+1000/fps+5),'-i',os.path.abspath(path)]
            if vis:
                scale=num(c.get('scale'),1,.005,5)
                if w*h*scale*scale>7680*4320*2:raise ValueError("Scaled layer exceeds pixel budget")
                sw=max(2,round(w*scale/2)*2);sh=max(2,round(h*scale/2)*2)
                chain=[f"fps={fps}",f"scale={sw}:{sh}:force_original_aspect_ratio=decrease:force_divisible_by=2", "setsar=1","format=rgba"]
                if ad.get('transfer') in ('smpte2084','arib-std-b67'):
                    chain=[f"fps={fps}","zscale=transfer=linear:npl=100","format=gbrpf32le","zscale=primaries=bt709","tonemap=tonemap=hable:desat=0","zscale=transfer=bt709:matrix=bt709:range=limited","format=yuv420p"]+chain[1:]
                # Let fps drain its final decoded frame. The overlay interval below is half-open.
                if kind!="image":chain.insert(0,"tpad=stop_mode=clone:stop=2")
                if rate!=1:chain[:0]=['settb=AVTB',f"setpts=PTS/{rate:.10g}"]
                if kind=='video' and opts.get('blendFPS16') and not ad.get('sticker05'):
                    # Each clip owns its timebase. Never interpolate across the composited edit.
                    at=next(k for k,f in enumerate(chain) if f.startswith('fps='))
                    chain[at:at]=['settb=AVTB',f'framerate=fps={fps}:interp_start=0:interp_end=255:scene=24:flags=scd']
                if lead:
                    grid=next(i for i,v in enumerate(chain) if v.startswith('fps='))
                    chain[grid]+=f':start_time=0'
                    chain[grid+1:grid+1]=[f'trim=start_frame={lead}','setpts=PTS-STARTPTS']
                from studio_transform import filters as transform_filters
                fit=next(k for k,f in enumerate(chain) if f.startswith('scale='))
                chain[fit:fit]=motion04.export_key(c,ad,a-st,p,j)+transform_filters(c)
                for key,lookup in [('filter',FILTERS),('effect',EFFECTS)]:
                    if c.get(key) in lookup: chain.append(lookup[c[key]])
                chain.extend(looks.effect_filters(c,p,j))
                chain.extend(studio_fx.filters(c))
                chain.extend(pack04.filters(c))
                chain.extend(visual05.clip_filters(c,a-st))
                chain.extend(color04.filters(c,p))
                chain+=["format=rgba",f"colorchannelmixer=aa={num(c.get('opacity'),1,0,1):.8f}"]
                chain.extend(transform05.mask(c,a-st))
                # Fade stage is measured in clip-local time even for a subrange.
                chain.append(f"setpts=PTS-STARTPTS+{sec(a-st)}/TB")
                if c.get('transition')=='fade':
                    f=min(cd,num(c.get('transitionDuration'),400,0,MAX_MS))
                    if f:chain.append(f"fade=t=in:st=0:d={sec(f)}:alpha=1")
                chain.extend(looks.transition_filters(c))
                if c['id'] in join_in:chain.extend(studio_joins.video(*join_in[c['id']]))
                if c['id'] in outgoing05:
                    jkind,jdur,_=outgoing05[c['id']];chain.extend(visual05.transition(jkind,jdur,cd,True))
                # Apply motion to the composited foreground after its clip-local entrance or seam.
                oldx=xpos(c,'x',start-st)+looks.motion(c,'x',start-st);oldy=xpos(c,'y',start-st)+looks.motion(c,'y',start-st)
                chain.append("setpts=PTS-STARTPTS")
                anim,oldx,oldy=motion04.compose(c,ad,w,h,fps,a,st,start,oldx,oldy);chain.extend(anim)
                first,last=frame_index(a-start,fps),frame_index(b-start,fps)
                if entrance or exit_kind:
                    # Pad the already cropped result. Outtakes and audio outside a trim
                    # are never reintroduced, even for a partial export through the cut.
                    lead_frames=pre if a-st<.501 else 0
                    tail_frames=post if en-b<.501 else 0
                    chain.extend([f'trim=end_frame={max(1,last-first)}','setpts=PTS-STARTPTS'])
                    if lead_frames or tail_frames:
                        chain.append(f'tpad=start_mode=clone:start={lead_frames}:stop_mode=clone:stop={tail_frames}')
                    offset=frame_index(a-st,fps)+pre-lead_frames
                    # tpad emits cloned frames with identical PTS in the bundled Windows build.
                    chain.append(f'setpts=N+{offset}')
                    if entrance:chain.extend(studio_joins.video(entrance,enter_frames*1000/fps,c["join"].get("curve20")))
                    if exit_kind in visual05.J:
                        total=(frame_index(cd,fps)+pre+post)*1000/fps
                        chain.extend(visual05.transition(exit_kind,exit_frames*1000/fps,total,True,curve=curves20.get(c["id"])))
                    first-=lead_frames;last+=tail_frames
                chain.append(f"setpts=PTS-STARTPTS+{first}")
                fg=f"v{j}";dst=f"o{j}"
                graph.append(f"[{n}:v:0]"+','.join(chain)+f"[{fg}]")
                transform05.blended(graph,c,vcur,fg,dst,f"x='(W-w)/2+W*({oldx})':y='(H-h)/2+H*({oldy})'",f"gte(t,{(first-.5)/fps:.12f})*lt(t,{(last-.5)/fps:.12f})",w,h,fps,frames/fps)
                vcur=dst
            if hear:
                k=f"a{j}";pad=round((a-start)*48);length=round((b-start)*48)-pad
                ac=[("aresample=48000:clev=1" if opts.get('_zeroDry') else "aresample=48000"),"aformat=sample_fmts=fltp:channel_layouts=stereo",f"atrim=end_sample={length}",f"asetpts=PTS-STARTPTS+{sec(a-st)}/TB",f"volume={num(c.get('volume'),0,-96,24):.4f}dB"]
                if rate!=1:
                    parts=[];r=rate
                    if c.get('preservePitch',True) is False:parts=[f'asetrate={max(1,round(48000*rate))}','aresample=48000']
                    else:
                        while r>2:parts.append('atempo=2');r/=2
                        while r<.5:parts.append('atempo=0.5');r*=2
                        parts.append(f'atempo={r:.10g}')
                    ac[2:2]=parts
                if seek>origin:
                    skip=round(seek*48)-round(origin*48)
                    ac[2:2]=[f'atrim=start_sample={skip}','asetpts=PTS-STARTPTS']
                if opts.get('_mono05'):ac.insert(0,'pan=stereo|c0=c0|c1=c0')
                ac.extend(audiofx.chain(c))
                ac.extend(audio04.clip_filters(c,length,sec(a-st)))
                ac.extend(studio_joins.audio(join_in.get(c['id']),join_out.get(c['id']),cd))
                for field,mode in [('fadeIn','in'),('fadeOut','out')]:
                    f=min(cd,num(c.get(field),0,0,MAX_MS))
                    if f: ac.append(f"afade=t={mode}:st={sec(0 if mode=='in' else cd-f)}:d={sec(f)}")
                ac+=['asetpts=PTS-STARTPTS',f"adelay={pad}S:all=1"]
                graph.append(f"[{n}:a:0]"+','.join(ac)+f"[{k}]");track_audio.setdefault(c.get('track'),[]).append(k)
            n+=1
        if video:
            import caption16
            burn=caps if opts.get('burnCaptions',True) else []
            vcur,n=caption16.overlay(burn,project.get('captionPreset15'),num(project.get('width'),w,16,8192),num(project.get('height'),h,16,8192),w,h,start,end,args,graph,vcur,n,p,cancelled)
            for c in burn:
                mode=(c.get('style05') or {}).get('preset15') or project.get('captionPreset15')
                if mode in caption16.MODES:continue
                sty=c.get('style05') or {};size=max(8,round(h*num(sty.get('size'),4.3,1,15)/100));cx=num(sty.get('x'),50,0,100)/100;cy=num(sty.get('y'),90,0,100)/100
                lines=str(c.get('text','')).splitlines()
                for i,line in enumerate(lines):
                    addtext(line,f"w*{cx:.6f}-tw/2",f"h*{cy:.6f}-th/2-{(len(lines)-1-i)*size*1.26:.4f}",size,color(sty.get('color'),'white'),max(start,num(c.get('start'),0,0,MAX_MS)),min(end,num(c.get('end'),0,0,MAX_MS)),color(sty.get('box'),'black') if sty.get('boxed',True) else False)
            tail=""
            if profiled:
                # The existing SDR overlay compositor uses limited 601 YUV444 as its backing representation for sRGB.
                # Recover RGB before changing either the transfer or the YCbCr matrix. Evaluate LUT once per code value.
                tail=",scale=in_color_matrix=bt601:in_range=tv:out_range=pc,format=gbrp16le"
                if space=='rec709':
                    x="val/maxval"; linear=f"if(lte({x},0.04045),{x}/12.92,pow(({x}+0.055)/1.055,2.4))"
                    expr=f"maxval*if(lt({linear},0.018),4.5*({linear}),1.099*pow({linear},0.45)-0.099)"
                    tail+=",lutrgb="+":".join(f"{ch}='{expr}'" for ch in "rgb")
                pix="yuv422p10le" if fmt=="mov" else "yuv420p"
                tail+=f",scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format={pix}"
                transfer='bt709' if space=='rec709' else 'iec61966-2-1'
                tail+=f",setparams=range=limited:color_primaries=bt709:color_trc={transfer}:colorspace=bt709"
            graph.append(f"[{vcur}]trim=end_frame={frames},setpts=PTS-STARTPTS{tail}[video]")
        if audio and zero_mix is not None:
            args+=['-f','f32le','-ar','48000','-ac','2','-i',str(zero_mix)]
            graph.append(f'[{n}:a:0]anull[audio]')
        elif audio:
            aud=audio04.mix_buses(graph,track_audio,tr,samples)
            graph.append(f"anullsrc=r=48000:cl=stereo,atrim=end_sample={samples}[sil]")
            graph.append('[sil]'+''.join(f"[{k}]" for k in aud)+f"amix=inputs={len(aud)+1}:normalize=0:duration=first,atrim=end_sample={samples}[audio]")
        (p/'graph.txt').write_text(';\n'.join(graph),encoding='utf-8')
        args+=['-filter_complex_script','graph.txt']
        if video:args+=['-map','[video]','-r',str(fps),'-fps_mode','cfr']
        if audio:args+=['-map','[audio]']
        args+=['-threads','3']
        codec=str(opts.get('codec','h264'));crf=str(int(num(opts.get('crf'),19,0,50))); br=int(num(opts.get('bitrate'),0,0,200000));
        args+=dict(mp4=(dict(h264=['-c:v','libx264','-preset','veryfast'],hevc=['-c:v','libx265','-preset','ultrafast','-x265-params','pools=1:frame-threads=2:log-level=error'],av1=['-c:v','libaom-av1','-cpu-used','8','-row-mt','1']).get(codec,['-c:v','libx264','-preset','veryfast'])+(['-b:v',f'{br}k','-maxrate',f'{br}k','-bufsize',f'{br*2}k'] if br else ['-crf',crf])+['-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart']),webm=['-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-crf','32','-b:v','0','-pix_fmt','yuv420p','-c:a','libopus'],gif=['-loop','0'],mov=['-c:v','prores_ks','-profile:v','2','-pix_fmt','yuv422p10le','-c:a','pcm_s24le'],png=['-c:v','png','-frames:v','1'],jpeg=['-c:v','mjpeg','-q:v','2','-frames:v','1'],webp=['-c:v','libwebp','-frames:v','1'],aac=['-c:a','aac','-b:a','192k'],wav=['-c:a','pcm_s24le'],flac=['-c:a','flac'],mp3=['-c:a','libmp3lame','-q:a','2'])[fmt]
        if profiled:
            args+=['-color_primaries','bt709','-color_trc','bt709' if space=='rec709' else 'iec61966-2-1','-colorspace','bt709','-color_range','tv']
            if fmt=='mp4':args[args.index('+faststart')]='+faststart+write_colr'
            elif fmt=='mov':args+=['-movflags','+write_colr']
        if fmt=='mp4':
            hw=opts.get('hardware') or 'cpu'
            if hw!='cpu':
                from export05 import HW
                if hw not in HW or not hw.startswith(codec+'_'):raise ValueError('Unsupported hardware encoder')
                k=args.index('-c:v');r=args.index('-pix_fmt',k)
                args[k:r]=['-c:v',hw,'-b:v',str(max(200,br or round(w*h*fps*.135/1000)))+'k']
            args+=['-movie_timescale','240000']
        if fmt=='webm' and br:args[args.index('-b:v')+1]=str(br)+'k'
        args+=['-progress','pipe:1','-nostats','-f',{'png':'image2','jpeg':'image2','webp':'webp','mov':'mov','aac':'adts'}.get(fmt,fmt),out]
        if opts.get('_zeroDry'):
            args[args.index('pcm_s24le')]='pcm_f32le';args[-2]='f32le'
        if cancelled(): raise RuntimeError("Export cancelled")
        with open(p/'err.txt','wb') as err:
            proc=subprocess.Popen(args,cwd=temp,stdout=subprocess.PIPE,stderr=err,stdin=subprocess.DEVNULL,text=True,encoding='utf-8',errors='replace')
            def report():
                for line in proc.stdout:
                    if line.startswith('out_time_us='):
                        try:onprogress(max(0,min(.999,int(line.split('=')[1])/(1000*dur))))
                        except (ValueError,TypeError):pass
            reader=threading.Thread(target=report,daemon=True);reader.start()
            try:
                while proc.poll() is None:
                    if cancelled():
                        proc.terminate()
                        try: proc.wait(2)
                        except subprocess.TimeoutExpired: proc.kill();proc.wait()
                        raise RuntimeError("Export cancelled")
                    time.sleep(.06)
            finally:
                if proc.poll() is None:proc.kill();proc.wait()
                reader.join(1);proc.stdout.close()
        if proc.returncode:
            msg=(p/'err.txt').read_text('utf-8','replace')[-2500:]
            raise RuntimeError("FFmpeg: "+msg)
        onprogress(1.)
    return out
