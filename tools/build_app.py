#!/usr/bin/env python3
"""Store-App-Version von Quizmas bauen (für Capacitor). Aufruf im Repo-Hauptordner:  python3 tools/build_app.py
Quelle:   src/weihnachtsquiz.html + src/fragen.json + src/fonts/ + app/web/app.js
Ergebnis: app/www/index.html (Fragen eingebettet, läuft komplett offline) und app/www/fonts/
Die PWA (index.html) und die Offline-Datei (dist/) baut weiterhin tools/build.py; dieses Skript ändert daran nichts.
Danach:   cd app && npm ci && npx cap sync
"""
import json,re,os,shutil,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=open(os.path.join(R,'src/weihnachtsquiz.html'),encoding='utf-8').read()
d=json.load(open(os.path.join(R,'src/fragen.json'),encoding='utf-8'))
ver=re.search(r'Version (\d+\.\d+)',h).group(1)
assert f'content="{ver}"' in h, 'meta version passt nicht zur Version im Text'
data=json.dumps(d,ensure_ascii=False).replace('</','<\\/')

def sub(old,new,count=1):
  global h
  assert old in h, 'Stelle für die App nicht gefunden (src geändert?): '+old[:80]
  h=h.replace(old,new,count)

# Fragen einbetten (wie in tools/build.py)
sub('fetch("fragen.json").then(r=>r.json()).then(d=>{D=d;init()}).catch(()=>{$("load").textContent="Die Fragen konnten nicht geladen werden. Bitte Seite neu laden."});','D=FRAGEN;init();')
sub('<script>\n{','<script>\nconst FRAGEN='+data+';\n{')
# Die App ist keine „WhatsApp-Vorschau“, auch wenn Android sie als WebView meldet
sub('const isWV=/; wv\\)/.test(navigator.userAgent)||(/Android/.test(navigator.userAgent)&&/Version\\/[\\d.]+ (Mobile )?Chrome/.test(navigator.userAgent));',
    'const isWV=!window.QZ_APP&&(/; wv\\)/.test(navigator.userAgent)||(/Android/.test(navigator.userAgent)&&/Version\\/[\\d.]+ (Mobile )?Chrome/.test(navigator.userAgent)));')
# Vollbild macht die App nativ
sub('&&(document.fullscreenEnabled!==false)&&!isWV;','&&(document.fullscreenEnabled!==false)&&!isWV&&!window.QZ_APP;')
# QR-Codes für Mitspieler zeigen auf die Online-Version, damit Handys ohne App per Kamera beitreten können
sub('const APPURL=','const APPURL=window.QZ_APP?"https://siegischneider.github.io/Quizmas-German/":')
assert 'fonts.googleapis' not in h and 'fonts.gstatic' not in h
# Kennung und App-Ergänzungen
sub('<head>','<head><script>window.QZ_APP=true</script><meta name="theme-color" content="#0d3326">')
app=open(os.path.join(R,'app/web/app.js'),encoding='utf-8').read().replace('</','<\\/')
i=h.rfind('</body>');assert i>0
h=h[:i]+'<script>\n'+app+'\n</script>\n'+h[i:]

# Content-Security-Policy wie in tools/build.py (nur eingebettete Skripte per SHA-256, Netz nur zur PeerJS-Vermittlung).
# Die Capacitor-Brücke wird nativ eingespeist und fällt nicht unter die Policy.
import hashlib,base64
PEERJS_HOSTS='https://0.peerjs.com wss://0.peerjs.com'
def csp(html):
  assert 'http-equiv="Content-Security-Policy"' not in html
  scripts=re.findall(r'<script>(.*?)</script>',html,flags=re.S)
  assert len(scripts)==html.count('<script'), 'Nur einfache <script>-Blöcke ohne Attribute erlaubt'
  hs=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode()+"'" for x in scripts)
  pol=("default-src 'self'; script-src 'self' "+hs+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self' data:; media-src 'self' data: blob:; connect-src 'self' "+PEERJS_HOSTS+"; worker-src 'self'; "
       "object-src 'none'; base-uri 'none'; form-action 'none'")
  assert '<meta charset="utf-8">\n' in html
  html=html.replace('<meta charset="utf-8">\n','',1)
  return html.replace('<head>','<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+pol+'">',1)
h=csp(h)

W=os.path.join(R,'app/www')
if os.path.isdir(W): shutil.rmtree(W)
os.makedirs(os.path.join(W,'fonts'))
open(os.path.join(W,'index.html'),'w',encoding='utf-8').write(h)
FD=os.path.join(R,'src/fonts')
for f in os.listdir(FD): shutil.copyfile(os.path.join(FD,f),os.path.join(W,'fonts',f))
open(os.path.join(W,'version.txt'),'w').write(ver)
print('Quizmas-App',ver,'gebaut:',sum(len(c['q']) for c in d),'Fragen in',len(d),'Kategorien ->',os.path.relpath(W,R))
