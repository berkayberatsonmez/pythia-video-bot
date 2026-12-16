"""V2 gündem sinyali (bağımlılıksız; yalnız standart kütüphane). bbs-instagram-brands/trend.py'nin küçük sürümü.

Google Trends RSS'inden (TR, US) bu markaya uyan güncel konuları bulur, kuyruk videolarıyla eşler ve
v2/gundem.json'a yazar: stamp, durum, kayitlar ve YARININ günü için SABİT kayıt (sabit[YYYY-MM-DD]).
Sabit kayıt bir kez yazılır, üzerine yazılmaz, silinmez: v2-queue.ts seçimi her gün baştan yeniden oynattığı için
geçmiş günlerin seçimi gündem verisi değişince kaymasın (ayrıntı: scripts/v2-trend.ts).

Güvenli: ağ/ayrıştırma hatası işi düşürmez (çıkış 0, mevcut dosya aynen kalır); yeni sabit kayıt yalnız bu koşuda
en az bir kaynak başarıyla okunduysa yazılır. Üçüncü taraf başlık yalnız eşleştirmede okunur; sabit kayıtlara yalnız
bizim konu kimliklerimiz girer. Yayın, push, anahtar yok.

Kullanım: python3 scripts/gundem-v2.py [--cikti v2/gundem.json] [--simdi 2027-01-05T07:23:00Z] [--girdi TR=dosya.xml US=dosya.xml]
(--girdi: ağ yerine dosyadan okur; testler için.)"""
import json,os,re,sys,tempfile
import xml.etree.ElementTree as ET
from datetime import datetime,timedelta,timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
MARKA='pythia'
YARI_OMUR=5.0;MAKS_ETKI=.15;MAKS_YAS=14.0;PENCERE_GUN=3;MIN_ETKI=.03
TAVAN={'dusuk':.05,'orta':.10,'yuksek':.15}
TRENDS='https://trends.google.com/trending/rss?geo=%s'
def _e(konu,anahtar,video,kanca):return dict(konu=konu,anahtar=tuple(anahtar.split('|')),video=tuple(video.split()),kanca=tuple(kanca.split('|')))
ESLEME={
'pythia':(
 _e('ay evresi',"dolunay|yeniay|yeni ay|tutulma",'ruyada-ucmak-ekran duserken-uyanmak uyudun-mu-0317','günlük durum|yarım cümle|sessizlik'),
 _e('retro',"retro|merkür|venüs",'uyudun-mu-0317 akrep-guven','pişmanlık|itiraf|yanlış inanış'),
 _e('burç',"burç|burc|astroloji|horoskop",'aslan-kova-kac akrep-guven','sayı tahmini|A/B|soru'),
 _e('rüya',"rüya|ruya",'ruyada-ucmak-ekran koridordaki-kapi duserken-uyanmak','soru|yarım cümle|itiraf')),
'conveyor':(
 _e('satisfying',"satisfying|asmr",'seal-asmr-rising wait-for-the-last-one','ses|dinleme|ritim|perde'),
 _e('sorting puzzle',"sorting puzzle|sıralama bulmaca|konveyör",'level-14-24-36 uc-saniyede-uc-can','meydan okuma|soru|A/B'))}[MARKA]
# Siyaset, ölüm, afet, suç, kişi haberleri, marka/telif karakterleri (bbs trend.py DISLAMA ile aynı).
DISLAMA=('seçim','cumhurbaşkan','belediye başkan','milletvekil','parti','meclis','siyas','savaş','saldırı','terör',
 'öldü','ölüm','vefat','hayatını kaybet','cenaze','intihar','deprem','yangın','sel ','afet','kaza','patlama',
 'cinayet','tutuklan','gözaltı','soruşturma','dava','hapis','skandal','taciz','kaçırıl',
 'disney','pokemon','pokémon','mario','minecraft','marvel','netflix','harry potter','star wars','barbie','frozen','squid game','roblox','fortnite')
def kucult(s):return (s or '').replace('İ','i').replace('I','ı').lower()
def sade(s):return ' '.join(re.sub(r'[^\w\s]',' ',kucult(s)).split())
def dislanir(m):
    t=' '+sade(m)+' ';return any(sade(d) in t or ' '+sade(d).strip() in t for d in DISLAMA)
def dt(x):
    try:
        d=parsedate_to_datetime(x) if isinstance(x,str) else None
        return d.astimezone(timezone.utc) if d else None
    except Exception:return None
def iso(d):return d.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def ayristir(xml,simdi):
    """Trends RSS → bu markaya uyan kayıtlar. Bozuk/DTD'li/boş XML → ValueError."""
    if not isinstance(xml,str) or not xml.strip() or re.search(r'<!(DOCTYPE|ENTITY)',xml,re.I):raise ValueError('bos/dtd')
    try:kok=ET.fromstring(xml)
    except ET.ParseError as e:raise ValueError('bozuk') from e
    out=[]
    for it in kok.iter('item'):
        baslik=tarih=None
        for c in it:
            ad=c.tag.rsplit('}',1)[-1]
            if ad=='title':baslik=(c.text or '').strip()
            elif ad=='pubDate':tarih=dt((c.text or '').strip())
        if not baslik or not tarih or tarih>simdi+timedelta(hours=1) or dislanir(baslik):continue
        t=' '+sade(baslik)
        if any(' '+sade(a) in t for g in ESLEME for a in g['anahtar']):
            out.append(dict(kaynak='google_trends',tarih=iso(tarih),marka=MARKA,konu=kucult(baslik),guven='dusuk',
                pencere=dict(bas=iso(tarih),son=iso(tarih+timedelta(days=PENCERE_GUN)))))
    return out
def agirlik(k,simdi):
    try:
        bas,son,t=[datetime.strptime(x,'%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc) for x in (k['pencere']['bas'],k['pencere']['son'],k['tarih'])]
        yas=(simdi-t).total_seconds()/86400
        return .5**(yas/YARI_OMUR) if bas<=simdi<=son and 0<=yas<=MAKS_YAS else 0.0
    except Exception:return 0.0
def eslesmeler(kayitlar,simdi):
    out=[]
    for k in kayitlar:
        try:
            e=min(TAVAN.get(k['guven'],0),MAKS_ETKI*agirlik(k,simdi))
            if e<MIN_ETKI or dislanir(k['konu']):continue
            t=' '+sade(k['konu'])
            for g in ESLEME:
                if any(' '+sade(a) in t for a in g['anahtar']):
                    out.append(dict(konu=g['konu'],kaynak=k['kaynak'],tarih=k['tarih'][:10],guven=k['guven'],etki=round(e,4),video=list(g['video']),kanca=list(g['kanca'])));break
        except Exception:continue
    return sorted(out,key=lambda m:(-m['etki'],m['konu'],m['kaynak'],m['tarih']))
def getir(url):
    if not url.startswith('https://'):return None
    try:
        from urllib.request import Request,urlopen
        with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; BBSLabsTrend/1.0)'}),timeout=10) as r:return r.read().decode('utf-8','replace')
    except Exception:return None
def oku(yol):
    try:
        g=json.loads(Path(yol).read_text(encoding='utf8'))
        return g if isinstance(g,dict) and g.get('surum')==1 and isinstance(g.get('sabit'),dict) else None
    except Exception:return None
def calistir(cikti,simdi,girdi=None):
    kayit=[];durum={}
    for geo in ('TR','US'):
        try:ham=(Path(girdi[geo]).read_text(encoding='utf8') if geo in girdi else None) if girdi is not None else getir(TRENDS%geo)
        except Exception:ham=None
        if ham is None:durum['google_trends_'+geo]='erisilemedi';continue
        try:r=ayristir(ham,simdi);kayit+=r;durum['google_trends_'+geo]='ok:%d'%len(r) if r else 'bos'
        except Exception:durum['google_trends_'+geo]='bozuk'
    tek={}
    for k in kayit:tek[(k['kaynak'],k['konu'],k['tarih'])]=k
    kayit=list(tek.values());calisti=any(v.startswith(('ok','bos')) for v in durum.values())
    eski=oku(cikti)
    if not calisti:
        print('gundem-v2: hiçbir kaynak okunamadı, dosya değişmedi',durum);return False
    yeni=dict(surum=1,stamp=int(simdi.timestamp()),durum=durum,kayitlar=kayit,sabit=dict((eski or {}).get('sabit') or {}))
    yarin=(simdi+timedelta(days=1)).strftime('%Y-%m-%d')
    m=eslesmeler(kayit,datetime.strptime(yarin+'T12:00:00Z','%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc))
    if m and yarin not in yeni['sabit']:yeni['sabit'][yarin]=dict(yazildi=int(simdi.timestamp()),toplama=int(simdi.timestamp()),eslesmeler=m)   # bir kez; üzerine yazılmaz
    Path(cikti).parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=str(Path(cikti).parent),suffix='.tmp')
    with os.fdopen(fd,'w',encoding='utf8') as f:json.dump(yeni,f,ensure_ascii=False,indent=1)
    os.replace(tmp,cikti);print('gundem-v2:',durum,'sabit:',sorted(yeni['sabit'])[-3:]);return True
if __name__=='__main__':
    a=sys.argv[1:];ay=lambda n,d=None:a[a.index(n)+1] if n in a else d
    simdi=datetime.strptime(ay('--simdi'),'%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc) if ay('--simdi') else datetime.now(timezone.utc)
    girdi=dict(x.split('=',1) for x in a[a.index('--girdi')+1:] if '=' in x) if '--girdi' in a else None
    try:calistir(ay('--cikti',str(Path(__file__).resolve().parent.parent/'v2'/'gundem.json')),simdi,girdi)
    except Exception as e:print('gundem-v2: hata, atlandı:',type(e).__name__)      # iş düşmez
    sys.exit(0)
