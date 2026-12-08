# Baut das englische Wörterbuch src/i18n_en.js aus tools/i18n/en/*.  Aufruf: python3 tools/i18n/mkdict.py src/i18n_en.js
import json,re,sys
import os
D=os.path.dirname(os.path.abspath(__file__))+'/'
def norm(t):
  i=[0]
  def f(m):
    n=m.group(1);rest=m.group(2) or ''
    if n=='':n=str(i[0]);i[0]+=1
    else:i[0]=int(n)+1
    return '{'+n+rest+'}'
  return re.sub(r'\{(\d*)((?:=[^:}]*:[^|}]*)?\|[^}]*)?\}',f,t.replace('⏎','\n'))
def load(fn):
  out={}
  for l in open(fn,encoding='utf8').read().split('\n'):
    if not l.strip():continue
    a,b=l.split('\t',1);out[a]=b
  return out
ukeys=json.load(open(D+'ui_keys.json'))
ekeys=[x['text'] for x in json.load(open(D+'engine.json'))]
N={};P={}
def cnt(s):return s.count('{}')
def add(k,v,pat=False):
  v=norm(v)
  nk=cnt(k);nv=len(set(re.findall(r'\{(\d+)',v)))
  if nk!=nv:print('PLATZHALTER',nk,nv,repr(k[:80]),file=sys.stderr)
  N[k]=v
  if pat and nk:P[k]=v
tr={}
for f in ['ui_en_a.txt','ui_en_b.txt','ui_en_c.txt']:tr.update(load(D+'en/'+f))
for i,k in enumerate(ukeys):
  if str(i) in tr:add(k,tr[str(i)])
  else:print('FEHLT ui',i,k[:60],file=sys.stderr)
et=load(D+'en/engine_en.txt')
for i,k in enumerate(ekeys):
  if str(i) in et:add(k,et[str(i)],True)
for l in open(D+'en/extra_en.txt',encoding='utf8').read().strip().split('\n'):
  a,b=l.split('\t');add(a,b,True)
names=json.load(open(D+'en/names.json'))
for k,v in names.items():
  if k not in N:N[k]=v
for k,v in {'Inf':'Inf','Art':'Art','Mech':'Mech','Pz':'Tank','Flak':'AAA','Jäg':'Ftr','TBo':'Tac','SBo':'Bmb','Tr':'Tr','UB':'Sub','Zer':'DD','Kr':'CA','FT':'CV','SS':'BB'}.items():N['#s:'+k]=v
for k,v in json.load(open(D+'en/ui_more.json')).items():add(k,v)
for k,v in json.load(open(D+'en/more.json')).items():
  if '{}' in k:add(k,v,True)
  else:N[k]=v
js='I18N.en='+json.dumps(N,ensure_ascii=False)+';\nI18P.en='+json.dumps(P,ensure_ascii=False)+';\n'
open(sys.argv[1],'w').write(js);print(len(N),len(P),len(js)//1024,'KB')
