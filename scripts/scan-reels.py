"""Use only allowlisted creative cues. Third-party text never reaches the renderer."""
import base64,json,os,re,statistics,time
from datetime import datetime,timezone,timedelta
from urllib.request import Request,urlopen
from urllib.parse import urlencode
APP='pythia'
CONFIG={
 'conveyor':('sorting puzzle satisfying #shorts','sort|pack|puzzle',{'color':'colour|color|renk','asmr':'asmr|satisfying'}),
 'pythia':('rüyada görmek rüya tabiri #shorts','rüya|ruya',{'repeat':'tekrar|sürekli|aynı|yeniden','emotion':'kork|mutlu|üzül|ağla|duygu|sevgi|hisset'})}
def read(url,params,token=None):
    data=urlencode(params)
    req=Request(url+'?'+data,headers={'Authorization':'Bearer '+token}) if token else Request(url,data.encode())
    with urlopen(req,timeout=12) as r:return json.load(r)
def scan(token,app):
    def fetch(path,**kwargs):return read('https://www.googleapis.com/youtube/v3/'+path,kwargs,token)['items']
    q,pattern,cues=CONFIG[app]
    after=(datetime.now(timezone.utc)-timedelta(days=21)).strftime('%Y-%m-%dT%H:%M:%SZ')
    rows=fetch('search',q=q,part='snippet',type='video',order='viewCount',videoDuration='short',maxResults=50,safeSearch='strict',publishedAfter=after,relevanceLanguage='tr' if app=='pythia' else 'en')
    ids=[r['id']['videoId'] for r in rows if re.search(pattern,r['snippet']['title'],re.I)]
    pool={}
    for r in fetch('videos',id=','.join(ids),part='snippet,contentDetails,statistics') if ids else []:
        d=re.fullmatch(r'PT(?:(\d+)M)?(?:(\d+)S)?',r['contentDetails']['duration'])
        if not d or not 5<=int(d[1] or 0)*60+int(d[2] or 0)<=60:continue
        sn=r['snippet']
        days=(time.time()-datetime.fromisoformat(sn['publishedAt'].replace('Z','+00:00')).timestamp())/86400
        if days<1:continue
        speed=int(r['statistics'].get('viewCount',0))/days
        ch=sn['channelId']
        if ch not in pool or pool[ch][0]<speed:pool[ch]=(speed,sn['title'])
    if len(pool)<5:return None
    threshold=max(100,1.5*statistics.median(x[0] for x in pool.values()))
    votes={k:sum(1 for rate,title in pool.values() if rate>=threshold and re.search(pattern,title,re.I)) for k,pattern in cues.items()}
    print(app,'channels',len(pool),'signals',votes)
    k=max(votes,key=votes.get)
    return k if votes[k]>=2 and list(votes.values()).count(votes[k])==1 else None
if __name__=='__main__':
    try:
        creds=json.loads(base64.b64decode(os.environ['CLIENT_B64']))
        client=creds.get('installed') or creds['web']
        refresh=json.loads(base64.b64decode(os.environ['GRANT_B64']))['refresh_token']
        token=read('https://oauth2.googleapis.com/token',dict(client_id=client['client_id'],client_secret=client['client_secret'],refresh_token=refresh,grant_type='refresh_token'))['access_token']
        cue=scan(token,APP)
        if cue and cue in CONFIG[APP][2]:
            with open(os.environ['GITHUB_ENV'],'a') as f:print('REEL_THEME='+cue,file=f)
        else:print('Normal rotation')
    except Exception as e:print('::warning::Trend unavailable, normal rotation. '+type(e).__name__)
