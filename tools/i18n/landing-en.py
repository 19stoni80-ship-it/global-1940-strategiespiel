# Baut site/en/index.html aus site/index.html (Ersetzungspaare in tools/i18n/seite/).  Aufruf: python3 tools/i18n/landing-en.py site/index.html site/en/index.html
import re,sys,importlib.util
import os
D=os.path.dirname(os.path.abspath(__file__))+'/seite/'
src=open(sys.argv[1]).read();miss=[]
for n in ['p1','p2','p3','p4','p5']:
  spec=importlib.util.spec_from_file_location(n,D+n+'.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
  for a,b in m.P:
    if a not in src:miss.append((n,a[:90]));continue
    src=src.replace(a,b)
open(sys.argv[2],'w').write(src)
print('fehlend:',len(miss));[print('  ',x) for x in miss]
body=src[src.index('<body'):]
body=re.sub(r'<script>[\s\S]*?</script>','',body)
left=[l.strip()[:150] for l in body.split('\n') if re.search(r'[äöüÄÖÜß]|\b(und|der|die|das|nicht|mit|Runde|Gebiet|Einheit|keine|ist|wird|auf|für|bei|zurück|Angriff|Kampf|Spiel|Mächte)\b',l)]
print('deutsch übrig:',len(left));[print('  ',x) for x in left[:60]]
