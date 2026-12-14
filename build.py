#!/usr/bin/env python3
"""Baut das Spiel als eine einzige Datei site/spiel.html aus den Quellen in src/
und schreibt die Versionskennung nach site/_build.txt (für die Neue-Version-Meldung)."""
import hashlib
from pathlib import Path
ROOT = Path(__file__).parent
FILES = ['data2.js', 'mapgen2.js', 'vec.js', 'engine.js', 'i18n_keys.js', 'i18n.js', 'i18n_en.js', 'i18n_es.js', 'i18n_it.js', 'i18n_pt.js', 'i18n_ru.js', 'i18n_zh.js', 'ai.js', 'gfx.js',
         'models.js', 'models2.js', 'models3.js', 'ui.js', 'news.js', 'tutorial.js']
code = "\n".join((ROOT / 'src' / f).read_text(encoding='utf-8') for f in FILES)
code = "\n".join(l for l in code.split("\n") if "module.exports" not in l)
html = (ROOT / 'src' / 'shell.html').read_text(encoding='utf-8').replace('/*CODE*/', code)
bid = hashlib.sha1(html.encode('utf-8')).hexdigest()[:12]
html = html.replace('__BUILD__', bid)
(ROOT / 'site').mkdir(exist_ok=True)
(ROOT / 'site' / 'spiel.html').write_text(html, encoding='utf-8')
(ROOT / 'site' / '_build.txt').write_text(bid, encoding='utf-8')
print('site/spiel.html gebaut:', len(html) // 1024, 'KB, Version', bid)
