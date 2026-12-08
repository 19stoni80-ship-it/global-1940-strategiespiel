#!/usr/bin/env python3
"""Erzeugt site/handbuch/Global-1940-Handbuch.pdf aus dem Handbuch-Teil von site/index.html.
Vorher den Spielserver lokal starten:
  PORT=8080 DATA_DIR=/tmp/g40 SSO_URL=off node site/_server/server.js
Dann: python3 tools/handbuch-pdf.py [http://localhost:8080] [de|en]   (en: englisches Handbuch aus /en/)
Braucht Python-Playwright mit Chromium. Gedruckt wird nur #handbuch (siehe @media print in index.html)."""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
url = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080').rstrip('/') + '/'
lang = sys.argv[2] if len(sys.argv) > 2 else 'de'
url += 'en/?lang=en' if lang == 'en' else '?lang=de'
out = Path(__file__).resolve().parent.parent / 'site' / 'handbuch' / ('Global-1940-Manual.pdf' if lang == 'en' else 'Global-1940-Handbuch.pdf')
out.parent.mkdir(exist_ok=True)
foot = ('<div style="width:100%;font:8px sans-serif;color:#888;padding:0 14mm;display:flex;justify-content:space-between">'
        '<span>Global 1940 · ' + ('Manual' if lang == 'en' else 'Handbuch') + '</span><span class="pageNumber"></span></div>')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900}, locale='en-US' if lang == 'en' else 'de-DE')
    pg.goto(url); time.sleep(1)
    pg.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');document.querySelectorAll('.faq details').forEach(d=>d.open=true)")
    time.sleep(1.5); pg.emulate_media(media='print')
    pg.pdf(path=str(out), format='A4', print_background=True, margin={'top': '16mm', 'bottom': '18mm', 'left': '14mm', 'right': '14mm'},
           display_header_footer=True, header_template='<span></span>', footer_template=foot)
    b.close()
print('geschrieben:', out)
