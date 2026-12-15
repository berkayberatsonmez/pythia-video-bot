"""Per-network final mix. Never overwrite a source render or change its duration."""
import os,sys,json,shutil,subprocess,tempfile,hashlib,re
from pathlib import Path
from urllib.parse import urlencode
from datetime import datetime,timezone,timedelta
APP='pythia'
PKG={'conveyor':'com.bbs.parcelperfect','pythia':'com.ruyatabircisi.ai'}[APP]
def url(net,day,slot,fmt):
    campaign='_'.join([APP,day,slot,fmt])
    params={'utm_source':net,'utm_campaign':campaign}
    return 'https://play.google.com/store/apps/details?'+urlencode(dict(id=PKG,**params,referrer=urlencode(params)))
def mix(src,net,fmt,slot,day,spoken=False):
    assert net in ('instagram','youtube','tiktok') and slot in ('morning','evening')
    assert re.fullmatch(r'[a-z0-9_-]+',fmt) and re.fullmatch(r'\d{8}',day)
    clips=Path('audio')
    line=json.loads((clips/'lines.json').read_text(encoding='utf8'))
    seed=int(hashlib.sha256((day+slot+fmt).encode()).hexdigest()[:8],16)
    options=[k for k in line if k[:-1]==fmt]
    if not options:options=['daily0'] if APP=='conveyor' else ['finish1']
    intro=options[seed%len(options)]
    trend=os.getenv('REEL_THEME','')
    if trend=='color' and fmt=='choice':intro='choice3'
    if trend=='asmr' and fmt=='seal':intro='seal2'
    if trend=='repeat' and fmt=='dream':intro='dream2'
    if trend=='emotion' and fmt=='dream':intro='dream1'
    out=src.with_name(src.stem+'-'+net+'.mp4')
    ff=shutil.which('ffmpeg')
    if not ff:
        import imageio_ffmpeg
        ff=imageio_ffmpeg.get_ffmpeg_exe()
    probe=shutil.which('ffprobe') or 'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe'
    meta=json.loads(subprocess.check_output([probe,'-v','error','-show_entries','stream=codec_type,width,height:format=duration','-of','json',str(src)]))
    stream=next(x for x in meta['streams'] if x['codec_type']=='video')
    w,h=stream['width'],stream['height']
    dur=float(meta['format']['duration'])
    assert dur>=5
    has_audio=any(x['codec_type']=='audio' for x in meta['streams'])
    with tempfile.TemporaryDirectory() as tmp:
        args=[ff,'-v','error','-y','-i',str(src)]
        filters=[]
        if not spoken:
            args+=['-i',str(clips/(intro+'.wav')),'-i',str(clips/('finish'+str(seed%2)+'.wav'))]
            start=int((dur-2.6)*1000)
            bed='[0:a]volume=0.27' if has_audio else 'anullsrc=r=44100:cl=stereo'
            filters+=[bed+f',apad,atrim=duration={dur}[bed]' if has_audio else bed+f',atrim=duration={dur}[bed]',
                '[1:a]aresample=44100,volume=1.4,adelay=100:all=1[hook]',
                f'[2:a]aresample=44100,volume=1.25,adelay={start}:all=1[tail]',
                '[bed][hook][tail]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.88:level=false[a]']
        if net!='tiktok':
            from PIL import Image,ImageDraw,ImageFont
            import qrcode
            code=qrcode.QRCode(border=4)
            code.add_data(url(net,day,slot,fmt))
            code.make(fit=True)
            code.box_size=max(2,int(w*.34)//(code.modules_count+8))
            qr=code.make_image().convert('RGB')
            pad=w//56
            bw=qr.width+pad*2
            card=Image.new('RGB',(bw,qr.height+pad*2+w//15),'white')
            card.paste(qr,(pad,pad))
            font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf' if os.name=='nt' else '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',w//36)
            ImageDraw.Draw(card).text((bw//2,qr.height+pad+w//36),'Google Play • Tara',fill='#12182b',anchor='mm',font=font)
            png=Path(tmp)/'qr.png'
            card.save(png)
            args+=['-i',str(png)]
            filters.append(f"[0:v][{1 if spoken else 3}:v]overlay=x=W*0.08:y=H*0.57:enable='gte(t,{dur-2.65})'[video]")
        if filters:args+=['-filter_complex',';'.join(filters)]
        args+=['-map','0:v' if net=='tiktok' else '[video]','-map','0:a' if spoken else '[a]']
        args+=['-c:v','copy'] if net=='tiktok' else ['-c:v','libx264','-preset','veryfast','-crf','17','-threads','2','-pix_fmt','yuv420p']
        args+=['-c:a','copy'] if spoken else ['-c:a','aac','-b:a','160k']
        subprocess.run(args+['-movflags','+faststart','-t',str(dur),str(out)],check=True,timeout=360)
        print(net,fmt,'existing narration' if spoken else intro,'QR' if net!='tiktok' else 'clean',flush=True)
    return out
if __name__=='__main__':
    if sys.argv[1]=='postpeer':
        meta=json.loads(Path('out/tiktok/postpeer.content.json').read_text())
        source=Path('out/tiktok/postpeer.mp4')
        result=mix(source,'tiktok',meta['format'],'morning',datetime.now(timezone(timedelta(hours=3))).strftime('%Y%m%d'))
        result.replace(source)
    else:mix(Path(sys.argv[1]),*sys.argv[2:6],sys.argv[6]=='1')
