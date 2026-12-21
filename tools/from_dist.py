#!/usr/bin/env python3
"""Gegenstück zu tools/build.py: macht aus einer fertigen Offline-Datei wieder src/weihnachtsquiz.html und src/fragen.json.
Aufruf im Repo-Hauptordner:  python3 tools/from_dist.py "Quizmas v1.98.html"
Danach python3 tools/build.py; dist/ ist dann byte-gleich mit der Eingabedatei."""
import re,json,base64,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src,out=sys.argv[1],os.path.join(R,'src')
h=open(src,encoding='utf-8').read()
FD=os.path.join(R,'src/fonts')
fonts={base64.b64encode(open(os.path.join(FD,f),'rb').read()).decode():f for f in os.listdir(FD) if f.endswith('.woff2')}
h=re.sub(r'url\("data:font/woff2;base64,([A-Za-z0-9+/=]+)"\)',lambda m:'url("fonts/'+fonts[m.group(1)]+'")',h)
m=re.match(r'(.*?<head>)<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="[^"]*">',h,re.S)
h=m.group(1)+'\n<meta charset="utf-8">'+h[m.end():]
i=h.index('<script>\nconst FRAGEN=')+len('<script>\nconst FRAGEN=')
dec=json.JSONDecoder();data,end=dec.raw_decode(h.replace('<\\/','</') if False else h[i:].replace('<\\/','</'),0)
# compute end in original by re-dumping
dump=json.dumps(data,ensure_ascii=False).replace('</','<\\/')
assert h[i:i+len(dump)]==dump
h=h[:i-len('const FRAGEN=')]+h[i+len(dump)+2:]
h=h.replace('D=FRAGEN;init();','fetch("fragen.json").then(r=>r.json()).then(d=>{D=d;init()}).catch(()=>{$("load").textContent="Die Fragen konnten nicht geladen werden. Bitte Seite neu laden."});',1)
open(out+'/weihnachtsquiz.html','w',encoding='utf-8').write(h)
json.dump(data,open(out+'/fragen.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
