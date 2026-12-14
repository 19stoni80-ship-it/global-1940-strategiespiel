#!/usr/bin/env python3
"""Erzeugt site/handbuch/Global-1940-Handbuch.pdf aus dem Handbuch-Teil von site/index.html.
Vorher den Spielserver lokal starten:
  PORT=8080 DATA_DIR=/tmp/g40 SSO_URL=off node site/_server/server.js
Dann: python3 tools/handbuch-pdf.py [http://localhost:8080] [de|en|es|it|pt|ru|zh]   (andere Sprachen aus /xx/)
Braucht Python-Playwright mit Chromium. Gedruckt wird nur #handbuch (siehe @media print in index.html)."""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
url = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080').rstrip('/') + '/'
lang = sys.argv[2] if len(sys.argv) > 2 else 'de'
url += '?lang=de' if lang == 'de' else '%s/?lang=%s' % (lang, lang)
out = Path(__file__).resolve().parent.parent / 'site' / 'handbuch' / {'de': 'Global-1940-Handbuch.pdf', 'en': 'Global-1940-Manual.pdf'}.get(lang, 'Global-1940-Manual-%s.pdf' % lang)
out.parent.mkdir(exist_ok=True)
foot = ('<div style="width:100%;font:8px sans-serif;color:#888;padding:0 14mm;display:flex;justify-content:space-between">'
        '<span>Global 1940 · ' + {'de': 'Handbuch', 'en': 'Manual', 'es': 'Manual', 'it': 'Manuale', 'pt': 'Manual', 'ru': 'Руководство', 'zh': '手册'}[lang] + '</span><span class="pageNumber"></span></div>')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900}, locale={'de': 'de-DE', 'en': 'en-US', 'es': 'es-ES', 'it': 'it-IT', 'pt': 'pt-BR', 'ru': 'ru-RU', 'zh': 'zh-CN'}[lang])
    pg.goto(url); time.sleep(1)
    pg.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');document.querySelectorAll('.faq details').forEach(d=>d.open=true)")
    time.sleep(1.5); pg.emulate_media(media='print')
    pg.pdf(path=str(out), format='A4', print_background=True, margin={'top': '16mm', 'bottom': '18mm', 'left': '14mm', 'right': '14mm'},
           display_header_footer=True, header_template='<span></span>', footer_template=foot)
    b.close()
print('geschrieben:', out)
