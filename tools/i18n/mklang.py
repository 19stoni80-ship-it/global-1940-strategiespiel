# Baut das Wörterbuch einer weiteren Sprache src/i18n_XX.js aus tools/i18n/XX/c*.txt
# (Zeilen "Nummer<TAB>Text", Nummer = Stelle in tools/i18n/keys_all.json, ⏎ = Zeilenumbruch).
# Prüft jede Übersetzung gegen die englische: Platzhalter, HTML-Tags, Leerzeichen am Rand.
# Fehlende Einträge fallen auf Englisch zurück.   Aufruf: python3 tools/i18n/mklang.py es [it zh ru pt]
import json, re, sys, os, glob, subprocess
D = os.path.dirname(os.path.abspath(__file__)) + '/'
R = os.path.dirname(os.path.dirname(os.path.dirname(D))) + '/'
en = json.loads(subprocess.check_output(['node', '-e',
  "global.I18N={};global.I18P={};eval(require('fs').readFileSync(process.argv[1],'utf8'));console.log(JSON.stringify([I18N.en,Object.keys(I18P.en)]))",
  R + 'src/i18n_en.js']))
EN, PK = en
keys = json.load(open(D + 'keys_all.json'))
ATTR = re.compile(r'\b(title|aria-label|placeholder|alt)="[^"]*"')
def tags(s): return sorted(ATTR.sub(r'\1=""', t) for t in re.findall(r'<[^>]+>', s))
def plain(s): return set(re.findall(r'\{(\d+)\}', s))
def allph(s): return set(re.findall(r'\{(\d+)', s))
def check(k, e, t):
  err = []
  if not plain(e) <= allph(t): err.append('Platzhalter fehlt %s' % sorted(plain(e) - allph(t)))
  n = k.count('{}')
  if any(int(i) >= max(n, len(allph(e))) for i in allph(t)): err.append('Platzhalter zu viel')
  if tags(e) != tags(t): err.append('HTML anders')
  if (e[:1] == ' ') != (t[:1] == ' ') and not t.startswith(('，', '：')): err.append('Leerzeichen vorne')
  if (e[-1:] == ' ') != (t[-1:] == ' '): err.append('Leerzeichen hinten')
  if re.search(r'\{\d+=[^:}]*:[^|}]*\|[^}]*\}|\{\d+\|[^}]*\}|\{\d+\}', t) is None and '{' in t and re.search(r'\{\d', t): err.append('Platzhalter-Form')
  return err
bad = 0
for L in sys.argv[1:]:
  T = {}
  for f in sorted(glob.glob(D + L + '/c*.txt')):
    for l in open(f, encoding='utf8').read().split('\n'):
      if not l.strip(): continue
      i, v = l.split('\t', 1); T[int(i)] = v.replace('⏎', '\n')
  N = {}; miss = 0
  for i, k in enumerate(keys):
    if k not in EN: continue
    e = EN[k]
    if i in T:
      t = T[i].strip(' ')
      T[i] = (' ' if e[:1] == ' ' else '') + t + (' ' if e[-1:] == ' ' else '')
      er = check(k, e, T[i])
      if er: bad += 1; print(L, i, er, repr(e[:70]), '→', repr(T[i][:70]))
      N[k] = T[i]
    else: N[k] = e; miss += 1
  for k in EN:
    if k not in N: N[k] = EN[k]; miss += 1
  P = {k: N[k] for k in PK}
  TK = json.load(open(D + 'tut_keys.json')); TT = {}
  if os.path.exists(D + L + '/tut.txt'):
    for l in open(D + L + '/tut.txt', encoding='utf8').read().split('\n'):
      if not l.strip(): continue
      i, v = l.split('\t', 1); i = int(i); e = TK[i]
      if tags(e) != tags(v): bad += 1; print(L, 'tut', i, 'HTML anders', repr(e[:60]))
      TT[e] = (' ' if e[:1] == ' ' else '') + v.strip(' ') + (' ' if e[-1:] == ' ' else '')
  print(L, 'Tutorial', len(TT), 'von', len(TK))
  V = [N.get(k) if N.get(k) != EN.get(k) else None for k in keys]
  open(R + 'src/i18n_%s.js' % L, 'w', encoding='utf8').write('i18nAdd(%s,%s,%s);\n' % (json.dumps(L), json.dumps(V, ensure_ascii=False, separators=(',', ':')), json.dumps(TT, ensure_ascii=False, separators=(',', ':'))))
  print(L, 'übersetzt', len(N) - miss, 'englisch übrig', miss)
open(R + 'src/i18n_keys.js', 'w', encoding='utf8').write('const I18K=%s;\n' % json.dumps(keys, ensure_ascii=False, separators=(',', ':')))
sys.exit(1 if bad else 0)
