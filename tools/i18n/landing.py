# Baut die Startseite in weiteren Sprachen aus site/index.html.
# Grundlage sind die Ersetzungspaare (deutsch, englisch) in tools/i18n/seite/p1–p5.py.
# Für es/it/pt/ru/zh stehen die Übersetzungen in tools/i18n/XX/seite*.txt (Zeilen "Nummer<TAB>Text",
# Nummer = Stelle in tools/i18n/seite_keys.json, ⏎ = Zeilenumbruch). Fehlt eine Übersetzung, gilt die englische.
# Aufruf: python3 tools/i18n/landing.py en es it pt ru zh      (schreibt site/XX/index.html)
import re, sys, os, json, glob, importlib.util
D = os.path.dirname(os.path.abspath(__file__)) + '/'
R = os.path.dirname(os.path.dirname(os.path.dirname(D))) + '/'
P = []
for n in ['p1', 'p2', 'p3', 'p4', 'p5']:
  spec = importlib.util.spec_from_file_location(n, D + 'seite/' + n + '.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
  P += m.P
KEYS = json.load(open(D + 'seite_keys.json'))
src0 = open(R + 'site/index.html', encoding='utf8').read()
def struct(v, L):
  if L == 'en': return v
  v = v.replace('/en/', '/%s/' % L).replace('lang="en"', 'lang="%s"' % L)
  if os.path.isdir(R + 'site/img/' + L): v = v.replace('img/en/', 'img/%s/' % L)
  return v.replace('Global-1940-Manual.pdf', 'Global-1940-Manual-%s.pdf' % L)
for L in sys.argv[1:]:
  T = {}
  for f in sorted(glob.glob(D + L + '/seite*.txt')):
    for l in open(f, encoding='utf8').read().split('\n'):
      if not l.strip(): continue
      i, v = l.split('\t', 1); T[KEYS[int(i)]] = v.replace('⏎', '\n')
  src = src0; miss = []; used = 0; done = []
  for a, b in P:
    a0 = a
    if a not in src:  # Schlüssel enthält Text eines früheren Paars (englisch) – in dieser Sprache schon übersetzt
      for eb, xv in done:
        if eb != xv and eb in a: a = a.replace(eb, xv)
      if a not in src:  # auch Teilstücke („ · “-getrennt) früherer Paare
        for eb, xv in done:
          es_, xs_ = [x.strip() for x in eb.split(' · ')], [x.strip() for x in xv.split(' · ')]
          if len(es_) == len(xs_) > 1:
            for e1, x1 in zip(es_, xs_):
              if e1 and e1 != x1 and a.startswith(e1 + ' '): a = x1 + a[len(e1):]
      if a not in src: miss.append(a[:90]); continue
    v = T.get(a0)
    if v is None: v = b
    else:
      used += 1; v = v.strip(' ')
      v = b[:len(b) - len(b.lstrip(' '))] + v + b[len(b.rstrip(' ')):]
    done.append((b, struct(v, L))); src = src.replace(a, struct(v, L))
  src = src.replace('<option value="/?lang=de" selected>', '<option value="/?lang=de">').replace('<span class="langcode" aria-hidden="true">DE ▾</span>', '<span class="langcode" aria-hidden="true">%s ▾</span>' % L.upper())
  src = src.replace('<option value="/%s/?lang=%s">' % (L, L), '<option value="/%s/?lang=%s" selected>' % (L, L))
  os.makedirs(R + 'site/' + L, exist_ok=True)
  open(R + 'site/%s/index.html' % L, 'w', encoding='utf8').write(src)
  body = re.sub(r'<script>[\s\S]*?</script>', '', src[src.index('<body'):])
  de = [x for x in body.split('\n') if re.search(r'[äöüÄÖÜß]|\b(und|der|die|das|nicht|mit|Runde|Gebiet|Einheit|keine|ist|wird|auf|für|bei|zurück|Angriff|Kampf|Spiel|Mächte)\b', x)]
  print(L, 'übersetzt', used, 'von', len(P), '· fehlende Paare', len(miss), '· deutsch übrig', len(de))
  for x in miss: print('   fehlt:', x)
