#!/usr/bin/env python3
"""Erzeugt die Spielbilder der Startseite in einer Sprache: site/img/XX/{start,kauf,europa,pazifik,schlacht,welt}.jpg
Vorher den Spielserver lokal starten und einen Spieler anlegen (siehe handbuch-pdf.py).
Aufruf: python3 tools/startseite-bilder.py http://localhost:8092 BENUTZER PASSWORT es [it pt ru zh]"""
import sys, time, os
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
B, USER, PW = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3]
ROOT = Path(__file__).resolve().parent.parent
CENTER = """(([id,z])=>{setZoom(z);const c=cellOf(id),w=$('mapwrap');w.scrollLeft=c.lx*UI.zoom-w.clientWidth/2;w.scrollTop=c.ly*UI.zoom-w.clientHeight/2;refresh();})"""
def save(pg, path, size=None):
    pg.mouse.move(1500, 990); time.sleep(.3); pg.evaluate("for(const e of document.querySelectorAll('.tip,#tip,.tooltip'))e.style.display='none';0")
    pg.screenshot(path='/tmp/_shot.png'); im = Image.open('/tmp/_shot.png').convert('RGB')
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(path, quality=86); print('  ', path)
with sync_playwright() as p:
    br = p.chromium.launch()
    for L in sys.argv[4:]:
        out = ROOT / 'site' / 'img' / L; out.mkdir(parents=True, exist_ok=True); print(L)
        ctx = br.new_context(viewport={'width': 1600, 'height': 1000}, locale=L); pg = ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"localStorage.setItem('g40-lang','{L}');localStorage.setItem('g40-dice','sofort');localStorage.setItem('g40-cas','self');localStorage.setItem('g40-sure','0')")
        pg.goto(B + '/?lang=' + L)
        pg.evaluate("([u,p])=>fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,password:p})})", [USER, PW]); time.sleep(.6)
        pg.goto(B + '/spiel'); pg.wait_for_function("typeof G!=='undefined'&&$('loading').style.display==='none'", timeout=60000); time.sleep(1)
        # Startfenster: neues Spiel (ohne Online-Liste und Kontozeile, wie auf der englischen Seite)
        pg.evaluate("showMenu('setup');0")
        time.sleep(.8)
        pg.evaluate("""for(const e of document.querySelectorAll('#menubox .acct,#menubox .onlg,#menubox [data-onlist]'))e.style.display='none';
          for(const h of document.querySelectorAll('#menubox h3,#menubox b'))if(h.textContent.trim().startsWith(L('Deine Online-Games'))){let s=h.closest('section,div.box,div.surow,div');if(s&&s.id!=='menubox')s.style.display='none';}0""")
        pg.click('#menubox [data-preset="X"]'); time.sleep(.3)
        save(pg, out / 'start.jpg')
        pg.click('#menubox [data-mact="start"]'); time.sleep(1.5)
        # Einkauf
        if not pg.evaluate("$('mBuy').classList.contains('on')"): pg.evaluate("openBuy&&openBuy()")
        time.sleep(.6)
        for t, n in [('inf', 3), ('arm', 2)]:
            for _ in range(n): pg.click(f'#mBuy button[data-bb="buy+"][data-t="{t}"]'); time.sleep(.1)
        time.sleep(.4); save(pg, out / 'kauf.jpg')
        pg.click('#mBuy [data-bb="confirm"]'); time.sleep(.8)
        time.sleep(.6)
        # Westeuropa im Kampfzug
        pg.evaluate(CENTER, ['fra', 1.55]); pg.evaluate("UI.sel='fra';refresh();0"); time.sleep(.8)
        save(pg, out / 'europa.jpg')
        pg.evaluate(CENTER, ['jap', 1.7]); pg.evaluate("UI.sel='jap';refresh();0"); time.sleep(.8)
        save(pg, out / 'pazifik.jpg')
        # Schlacht um Frankreich, Verlustwahl offen
        pg.evaluate("""(()=>{G.units=G.units.filter(u=>u.loc!=='fra');for(const t of ['inf','inf','inf','art','arm','ftr'])G.units.push({id:G.nextId++,t,o:'F',loc:'fra',ml:1,dmg:0});
          for(const t of ['inf','inf','art','arm','arm','arm','ftr','tac'])G.units.push({id:G.nextId++,t,o:'G',loc:'fra',ml:0,dmg:0,cm:1,from:'nor'});refresh();})()""")
        pg.evaluate(CENTER, ['fra', 1.55]); time.sleep(.3)
        pg.evaluate("endCombatMove();refresh();const b=G.battles.find(b=>b.loc==='fra');openBattle(b.id);RNG=()=>Math.random()*0.75;0"); time.sleep(.8)
        pg.click('#battlebox [data-bact="round"]')
        for _ in range(40):
            if pg.evaluate("!!UI.choice"): break
            time.sleep(.25)
        time.sleep(.6); save(pg, out / 'schlacht.jpg')
        pg.evaluate("for(const m of document.querySelectorAll('.modal'))m.classList.remove('on','aside','mini');0"); time.sleep(.3)
        # Weltkarte (Ausschnitt Atlantik/Afrika, kleiner Maßstab)
        pg.evaluate(CENTER, ['alg', 0.62]); pg.evaluate("UI.sel=null;refresh();0"); pg.mouse.move(1500, 990); time.sleep(.8)
        pg.screenshot(path='/tmp/_shot.png', clip={'x': 0, 'y': 140, 'width': 1230, 'height': 640})
        Image.open('/tmp/_shot.png').convert('RGB').save(out / 'welt.jpg', quality=86); print('  ', out / 'welt.jpg')
        if errs: print('  Fehler:', errs[:3])
        ctx.close()
    br.close()
