#!/usr/bin/env python3
"""Baut index.html (eine einzige, eigenständige Datei) aus den Quellen in src/."""
from pathlib import Path
ROOT = Path(__file__).parent
FILES = ['data2.js', 'mapgen2.js', 'vec.js', 'engine.js', 'ai.js', 'gfx.js',
         'models.js', 'models2.js', 'models3.js', 'ui.js']
code = "\n".join((ROOT / 'src' / f).read_text(encoding='utf-8') for f in FILES)
code = "\n".join(l for l in code.split("\n") if "module.exports" not in l)
html = (ROOT / 'src' / 'shell.html').read_text(encoding='utf-8').replace('/*CODE*/', code)
(ROOT / 'index.html').write_text(html, encoding='utf-8')
print('index.html gebaut:', len(html) // 1024, 'KB')
