# Prüft, ob jeder mit L(...) / L`...` markierte Text der Oberfläche eine englische Übersetzung hat.
# Aufruf: python3 tools/i18n/check.py   (Exit-Code 1, wenn etwas fehlt)
import sys,os,json,subprocess
D=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(D))
sys.path.insert(0,D)
from extract import scan
K=set(json.loads(subprocess.run(['node','-e',"const fs=require('fs');const I18N={},I18P={};eval(fs.readFileSync(process.argv[1],'utf8'));console.log(JSON.stringify(Object.keys(I18N.en)))",R+'/src/i18n_en.js'],capture_output=True,text=True).stdout))
miss=[]
for f in ['ui.js','news.js','tutorial.js','gfx.js','models.js']:
  s=open(R+'/src/'+f).read()
  for k,a,b,v in scan(s):
    if not(s[max(0,a-2):a].endswith('L(') or s[a-1]=='L'):continue
    t=v if k=='s' else '{}'.join(v)
    if t not in K and t not in('beforeend','afterend'):miss.append((f,t))
for f,t in miss:print('FEHLT',f,repr(t[:160]))
print('Übersetzungen fehlen:',len(miss));sys.exit(1 if miss else 0)
