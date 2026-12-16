#!/usr/bin/env python3
"""Quizmas bauen. Aufruf im Repo-Hauptordner:  python3 tools/build.py
Quelle:  src/weihnachtsquiz.html (lädt fragen.json per fetch) + src/fragen.json
Ergebnis:
  index.html, sw.js, manifest.webmanifest, .nojekyll  -> GitHub Pages (PWA)
  dist/Quizmas v<Version>.html                         -> Offline-Einzeldatei
"""
import json,re,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=open(os.path.join(R,'src/weihnachtsquiz.html'),encoding='utf-8').read()
d=json.load(open(os.path.join(R,'src/fragen.json'),encoding='utf-8'))
ver=re.search(r'Version (\d+\.\d+)',h).group(1)
assert f'content="{ver}"' in h, 'meta version passt nicht zur Version im Text'
nv=re.search(r'const NEU=\[\s*\{v:"([\d.]+)"',h)
if not nv or nv.group(1)!=ver: print(f'HINWEIS: In src/weihnachtsquiz.html fehlt bei NEU (\u201eWas ist neu?\u201c) ein Eintrag f\u00fcr Version {ver}.')
data=json.dumps(d,ensure_ascii=False).replace('</','<\\/')
old='fetch("fragen.json").then(r=>r.json()).then(d=>{D=d;init()}).catch(()=>{$("load").textContent="Die Fragen konnten nicht geladen werden. Bitte Seite neu laden."});'
assert old in h
one=h.replace(old,'D=FRAGEN;init();').replace('<script>\n{','<script>\nconst FRAGEN='+data+';\n{',1)
os.makedirs(os.path.join(R,'dist'),exist_ok=True)
open(os.path.join(R,f'dist/Quizmas v{ver}.html'),'w',encoding='utf-8').write(one)
head='<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#0d3326"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Quizmas"><script>window.QZ_PWA=true</script>'
open(os.path.join(R,'index.html'),'w',encoding='utf-8').write(one.replace('<head>','<head>'+head,1))
json.dump({"name":"Quizmas – Das Weihnachtsquiz","short_name":"Quizmas","description":"Weihnachtsquiz im Jeopardy-Stil für die ganze Familie","start_url":"./","scope":"./","id":"./","display":"standalone","orientation":"any","background_color":"#0d3326","theme_color":"#0d3326","lang":"de",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(os.path.join(R,'manifest.webmanifest'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
open(os.path.join(R,'sw.js'),'w',encoding='utf-8').write('''/* Quizmas Service Worker – Version %s */
const C="quizmas-%s";
const F=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("./index.html"))))});
'''%(ver,ver))
open(os.path.join(R,'.nojekyll'),'w').write('')
print('Quizmas',ver,'gebaut:',sum(len(c['q']) for c in d),'Fragen in',len(d),'Kategorien')
