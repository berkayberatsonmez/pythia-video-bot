"""Nabız: GitHub'ın saatli işleri 5–23 saat gecikiyor, cron-job.org'un başlattığı işler ise dakik. Dakik iş bitince (workflow_run) bu dosya çalışır,
zamanı gelmiş ama başlamamış işi bir kez başlatır. Yeni servis, yeni cron ve yeni anahtar yok. Geç gelen saatli iş yedek kalır:
YouTube'da gün için yer ayırma (ytKey) ve aynı başlık koruması, V3 havuzunda 'zaten hazır' kontrolü ikinci kopyayı keser.
Yalnız standart kitaplık. Kural: NABIZ_KURAL='[{"is":"daily-video.yml","girdi":{"mode":"youtube"},"sonra":"20:30"},{"is":"v3-uret.yml","gun":4}]'
Komut: python3 nabiz.py [--kuru]"""
import json,os,sys,urllib.error,urllib.request
from datetime import datetime,timedelta,timezone
TR=timezone(timedelta(hours=3))
def zaman(s):return datetime.fromisoformat(s.replace('Z','+00:00'))
def gerekli(kural,kosular,simdi):
    """(bool, neden). kosular: [{event,status,conclusion,created_at}] yeni→eski. Çalışan ya da başarılı iş varken asla True dönmez."""
    iyi=lambda r:r['status']!='completed' or r['conclusion']=='success'
    if any(r['status']!='completed' for r in kosular):return False,'iş zaten sırada ya da çalışıyor'
    if 'gun' in kural:
        son=[zaman(r['created_at']) for r in kosular if iyi(r)]
        if son and simdi-max(son)<timedelta(days=kural['gun']):return False,'son başarılı koşu yeterince yeni'
        bas=simdi-timedelta(days=1)
    else:
        sa,dk=map(int,kural['sonra'].split(':'));bas=simdi.astimezone(TR).replace(hour=sa,minute=dk,second=0,microsecond=0)
        if simdi<bas:return False,'zamanı gelmedi'
        if any(iyi(r) and r['event']=='workflow_dispatch' and zaman(r['created_at'])>=bas for r in kosular):return False,'bugün başlatıldı'
    if sum(r['event']=='workflow_dispatch' and zaman(r['created_at'])>=bas for r in kosular)>=kural.get('deneme',2):return False,'bugünkü deneme hakkı bitti'
    return True,'zamanı geçti, başlamadı'
class Api:
    def __init__(s,repo,anahtar):s.k='https://api.github.com/repos/%s/actions/workflows/'%repo;s.a=anahtar
    def _(s,yol,veri=None):
        r=urllib.request.Request(s.k+yol,data=json.dumps(veri).encode() if veri is not None else None,headers={'Authorization':'Bearer '+s.a,'Accept':'application/vnd.github+json','Content-Type':'application/json'})
        with urllib.request.urlopen(r,timeout=30) as c:b=c.read();return json.loads(b) if b else None
    def kosular(s,i):return s._(i+'/runs?branch=main&per_page=50')['workflow_runs']
    def baslat(s,i,girdi):s._(i+'/dispatches',dict(ref='main',inputs=girdi or {}))
def calis(api,kurallar,simdi,kuru=False):
    R=[]
    for k in kurallar:
        try:
            ok,neden=gerekli(k,api.kosular(k['is']),simdi)
            if ok and not kuru:api.baslat(k['is'],k.get('girdi'));neden+=', başlatıldı'
        except urllib.error.HTTPError as e:ok,neden=False,'GitHub yanıtı %d'%e.code
        R.append((k['is'],ok,neden))
    return R
if __name__=='__main__':
    if os.getenv('V3_NABIZ')!='1' and '--kuru' not in sys.argv:print('nabız kapalı');sys.exit(0)
    for i,ok,n in calis(Api(os.environ['GITHUB_REPOSITORY'],os.environ['GH_TOKEN']),json.loads(os.environ['NABIZ_KURAL']),datetime.now(timezone.utc),'--kuru' in sys.argv):print(i,'→',n)
