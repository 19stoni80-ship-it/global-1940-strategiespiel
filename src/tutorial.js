// ---------- Tutorial: geführte Übungspartien (Menü → Tutorial) ----------
// Jedes Kapitel baut eine eigene Lage auf der echten Karte. Eine Sprechblase erklärt Schritt für Schritt,
// hebt Gebiete und Knöpfe hervor und geht weiter, sobald der Spieler den Schritt gemacht hat.
// Der eigentliche Spielstand bleibt unberührt: Er wird vorher gemerkt, im Tutorial wird nichts gespeichert,
// und die KI zieht nicht. Beim Beenden kehrt das Spiel zum vorherigen Stand zurück.
const TUT={on:false,ch:null,i:0,steps:[],backup:null,onlId:null,timer:0,mem:{},done:false,min:false};
const tx=o=>typeof o==='string'?o:(o[LANG]||(LANG!=='de'&&I18T[LANG]&&I18T[LANG][o.en])||(LANG==='de'?o.de:o.en||o.de));
const tCnt=(o,t,loc,f)=>G.units.filter(u=>u.o===o&&(!t||u.t===t)&&(!loc||u.loc===loc)&&(!f||f(u))).length;
const tUnit=(o,t,loc,f)=>G.units.find(u=>u.o===o&&u.t===t&&(!loc||u.loc===loc)&&(!f||f(u)));
const tMenuOpen=()=>$('mMenu').classList.contains('on');
const tBuyOpen=()=>$('mBuy').classList.contains('on');
const tBattleOpen=()=>$('mBattle').classList.contains('on');
// Übersichtlich halten: Feindliche Einheiten, die schon mit eigenen in einem Feld stehen, entfernen (sonst gäbe es Kämpfe, um die es im Kapitel nicht geht)
function tClean(p){const here=new Set(G.units.filter(u=>u.o===p).map(u=>u.loc));G.units=G.units.filter(u=>!(here.has(u.loc)&&u.o!==p&&atWar(p,u.o)));}
function tGo(){UI.warnOk=true;nextPhase();}   // „Phase beenden“ wie der Knopf, ohne Eingriffs-Warnung
function tFinishBattles(){aiBattles();}

// ---- Kapitel ----
const TUT_CH=[
{id:'basics',p:'G',icon:'①',
 name:{de:'Grundlagen',en:'Basics'},
 desc:{de:'Karte und Bedienung, Kaufen, Angreifen, Kampf und Verluste, Nichtkampfbewegung, Aufstellen, Einkommen.',en:'Map and controls, buying, attacking, combat and casualties, non-combat move, placing, income.'},
 setup(){setWar('G','R');G.units=G.units.filter(u=>!(u.loc==='epol'&&u.o==='R'));
   G.units.push({id:G.nextId++,t:'inf',o:'R',loc:'epol',ml:1,dmg:0});tClean('G');},
 steps:[
  {t:{de:'Willkommen bei Global 1940',en:'Welcome to Global 1940'},
   x:{de:'In diesem Kapitel spielst du einen Zug als <b>Deutschland</b>. Du lernst die Karte kennen, kaufst Truppen, greifst an und stellst neue Einheiten auf.<br><br>Ein Zug hat immer dieselben Phasen: <b>Kaufen → Kampfbewegung → Kämpfe → Nichtkampfbewegung → Aufstellen → Einkommen</b>.<br><br>Diese Übungspartie wird nicht gespeichert – dein eigenes Spiel bleibt unverändert.',
      en:'In this chapter you play one turn as <b>Germany</b>. You get to know the map, buy troops, attack and place new units.<br><br>A turn always has the same phases: <b>Purchase → Combat move → Battles → Non-combat move → Place → Income</b>.<br><br>This practice game is not saved – your own game stays unchanged.'},
   pre(){if(tBuyOpen())$('mBuy').classList.remove('on');}},
  {t:{de:'Die Karte',en:'The map'},
   x:{de:'Mit dem Mausrad (oder zwei Fingern) zoomst du, mit gedrückter rechter Maustaste (oder einem Finger) verschiebst du die Karte.<br><br><b>Klicke jetzt auf Deutschland.</b>',en:'Use the mouse wheel (or two fingers) to zoom; hold the right mouse button (or drag with one finger) to move the map.<br><br><b>Now click on Germany.</b>'},
   hl:['ger'],focus:'ger',done:()=>UI.sel==='ger',auto(){UI.sel='ger';refresh();}},
  {t:{de:'Gebiete und Einheiten',en:'Territories and units'},
   x:{de:'Rechts siehst du jetzt alles über Deutschland: Besitzer, Wert in IPC (Einkommen), Fabrik und Basen und alle Einheiten dort.<br><br>Die Zahl neben dem Namen auf der Karte ist der Wert des Gebiets. Die Zahl unter einer Figur sagt, wie viele davon dort stehen.',en:'On the right you now see everything about Germany: owner, value in IPC (income), factory and bases and all units there.<br><br>The number next to a name on the map is the territory\'s value. The number below a piece tells how many of them are there.'},
   dom:'#selbox'},
  {t:{de:'Die Mächte',en:'The powers'},
   x:{de:'Oben stehen alle neun Mächte in Zugreihenfolge. Hervorgehoben ist, wer gerade am Zug ist. Darunter: Kasse und Einkommen in IPC.<br><br>Achse: Deutschland, Japan, Italien. Alliierte: Sowjetunion, USA, China, Großbritannien, ANZAC, Frankreich.',en:'At the top are all nine powers in turn order. The one whose turn it is is highlighted. Below: treasury and income in IPC.<br><br>Axis: Germany, Japan, Italy. Allies: Soviet Union, USA, China, United Kingdom, ANZAC, France.'},
   dom:'#order'},
  {t:{de:'Kaufen',en:'Purchase'},
   x:{de:'Jeder Zug beginnt mit dem Einkauf. Deutschland hat 30 IPC.<br><br><b>Kaufe einen Panzer und zwei Infanterie</b> (Bild anklicken oder „+“).',en:'Every turn starts with the purchase. Germany has 30 IPC.<br><br><b>Buy one tank and two infantry</b> (click the picture or “+”).'},
   pre(){if(!tBuyOpen())openBuy();},dom:'#mBuy .box',
   done:()=>(G.buy.arm||0)>=1&&(G.buy.inf||0)>=2,auto(){G.buy.arm=Math.max(1,G.buy.arm||0);G.buy.inf=Math.max(2,G.buy.inf||0);renderBuy();}},
  {t:{de:'Kauf bestätigen',en:'Confirm purchase'},
   x:{de:'Gut! Die neuen Einheiten kommen erst am Ende des Zugs auf die Karte – in der Phase „Aufstellen“.<br><br><b>Klicke auf „Kauf bestätigen“.</b>',en:'Good! New units only arrive on the map at the end of the turn – in the “Place” phase.<br><br><b>Click “Confirm purchase”.</b>'},
   dom:'#mBuy [data-bb="confirm"], #bNext',done:()=>G.phase==='combat',auto(){$('mBuy').classList.remove('on');tGo();}},
  {t:{de:'Kampfbewegung: Panzer',en:'Combat move: tank'},
   x:{de:'Jetzt wird angegriffen. Deutschland ist mit der Sowjetunion im Krieg (in dieser Übung).<br><br><b>Ziehe den Panzer aus Polen nach Ostpolen</b>: Panzer-Bild in Polen anklicken und mit gedrückter Maustaste auf Ostpolen ziehen. Erlaubte Ziele leuchten auf.',en:'Now it is time to attack. Germany is at war with the Soviet Union (in this exercise).<br><br><b>Drag the tank from Poland to Eastern Poland</b>: click the tank picture in Poland and drag it onto Eastern Poland while holding the button. Allowed targets light up.'},
   hl:['pol','epol'],focus:'pol',pre(){$('mBuy').classList.remove('on');},
   done:()=>tCnt('G','arm','epol')>=1,auto(){const u=tUnit('G','arm','pol');if(u)moveUnits([u.id],'epol','combat');refresh();}},
  {t:{de:'Kampfbewegung: Infanterie',en:'Combat move: infantry'},
   x:{de:'Noch mehr Truppen erhöhen die Siegchance. <b>Ziehe auch eine Infanterie aus Polen nach Ostpolen.</b><br><br>Oben in der Leiste „Geplante Angriffe“ siehst du die Siegchance jedes Angriffs.',en:'More troops raise the chance of victory. <b>Also drag one infantry from Poland to Eastern Poland.</b><br><br>The “Planned attacks” bar at the top shows the chance of victory for every attack.'},
   hl:['pol','epol'],dom:'#fightbar',
   done:()=>tCnt('G','inf','epol')>=1,auto(){const u=tUnit('G','inf','pol');if(u)moveUnits([u.id],'epol','combat');refresh();}},
  {t:{de:'Kampfbewegung beenden',en:'End combat move'},
   x:{de:'Alle Angriffe sind geplant. <b>Klicke oben auf „Kampfbewegung beenden“.</b><br><br>Falls ein Hinweis erscheint, dass der Gegner eingreifen kann, wähle „Trotzdem angreifen“.',en:'All attacks are planned. <b>Click “End combat move” at the top.</b><br><br>If a notice says the enemy can intervene, choose “Attack anyway”.'},
   dom:'#bNext, #menubox [data-iact="go"]',done:()=>G.phase==='battle',auto(){$('mMenu').classList.remove('on');tGo();}},
  {t:{de:'Kampf austragen',en:'Fight the battle'},
   x:{de:'Rechts stehen alle Kämpfe. <b>Klicke bei Ostpolen auf „Austragen“</b> und dann im Kampffenster auf <b>„Runde würfeln“</b>.<br><br>Jede Einheit würfelt einmal: Ein Wurf <b>kleiner oder gleich ihrem Kampfwert</b> ist ein Treffer (Infanterie greift mit 1 an, Panzer mit 3).',en:'All battles are listed on the right. <b>Click “Fight” for Eastern Poland</b> and then <b>“Roll round”</b> in the battle window.<br><br>Every unit rolls once: a roll <b>equal to or below its combat value</b> is a hit (infantry attacks at 1, tanks at 3).'},
   hl:['epol'],focus:'epol',dom:'#phasebox [data-act="battle"], #battlebox [data-bact="round"], #battlebox [data-bact="close"]',
   done:()=>G.battles.length>0&&G.battles.every(b=>b.done),auto(){if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}tFinishBattles();refresh();}},
  {t:{de:'Verluste',en:'Casualties'},
   x:{de:'Gut gemacht! Wer Treffer abbekommt, wählt selbst, welche Einheiten er verliert – meist die billigsten. Unter „Menü → Treffer entfernen“ kannst du das auch automatisch erledigen lassen.<br><br>Ist das Gebiet erobert, gehört es dir – sein Einkommen zählt ab dem nächsten Einkommen.<br><br>Schließe das Kampffenster und <b>klicke oben auf „Weiter zur Nichtkampfbewegung“.</b>',en:'Well done! Whoever takes hits chooses which units to lose – usually the cheapest. Under “Menu → Remove casualties” you can let the game do that automatically.<br><br>A conquered territory is yours – its income counts from the next income.<br><br>Close the battle window and <b>click “Continue to non-combat move” at the top.</b>'},
   dom:'#battlebox [data-bact="close"], #bNext',done:()=>G.phase==='noncombat',auto(){if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}tGo();}},
  {t:{de:'Nichtkampfbewegung',en:'Non-combat move'},
   x:{de:'Jetzt verschiebst du Truppen in eigene oder verbündete Gebiete – ohne Kampf. Einheiten, die schon angegriffen haben, bleiben stehen.<br><br><b>Ziehe eine Infanterie aus Deutschland nach Polen</b>, um die Front zu verstärken.',en:'Now you move troops into your own or allied territories – no fighting. Units that already attacked stay put.<br><br><b>Drag one infantry from Germany to Poland</b> to reinforce the front.'},
   hl:['ger','pol'],focus:'ger',pre(){TUT.mem.polInf=tCnt('G','inf','pol');},
   done:()=>tCnt('G','inf','pol')>TUT.mem.polInf,auto(){const u=tUnit('G','inf','ger');if(u)moveUnits([u.id],'pol','noncombat');refresh();}},
  {t:{de:'Bewegung beenden',en:'End movement'},
   x:{de:'<b>Klicke oben auf „Bewegung beenden“.</b> Danach stellst du die gekauften Einheiten auf.',en:'<b>Click “End movement” at the top.</b> Then you place the units you bought.'},
   dom:'#bNext',done:()=>G.phase==='mobilize',auto(){tGo();}},
  {t:{de:'Aufstellen',en:'Place units'},
   x:{de:'Neue Einheiten erscheinen in Gebieten mit eigener <b>Fabrik</b> (Industriekomplex, ■). Deutschland hat eine.<br><br>Rechts: bei einer Einheit auf „Aufstellen“ klicken, dann auf <b>Deutschland</b> klicken. <b>Stelle alle drei Einheiten auf.</b>',en:'New units appear in territories with your own <b>factory</b> (industrial complex, ■). Germany has one.<br><br>On the right: click “Place” next to a unit, then click on <b>Germany</b>. <b>Place all three units.</b>'},
   hl:['ger'],focus:'ger',dom:'#phasebox [data-act="place"]',done:()=>!remainingToPlace(),auto(){aiMobilize('G');UI.placing=null;refresh();}},
  {t:{de:'Zug beenden und Einkommen',en:'End turn and income'},
   x:{de:'<b>Klicke auf „Zug beenden“.</b> Dann bekommst du dein Einkommen: den Wert aller deiner Gebiete plus Boni für erfüllte <b>Nationalziele</b>. Damit kaufst du im nächsten Zug.',en:'<b>Click “End turn”.</b> Then you receive your income: the value of all your territories plus bonuses for completed <b>national objectives</b>. You use it to buy next turn.'},
   dom:'#bNext',done:()=>G.turn!==ORDER.indexOf('G'),auto(){tGo();}},
  {t:{de:'Geschafft!',en:'Done!'},
   x:{de:'Das war ein ganzer Zug. Danach ziehen die anderen Mächte – in einem echten Spiel macht das die KI oder deine Mitspieler.<br><br>Ziel des Spiels: Die Achse gewinnt mit 8 Siegstädten in Europa oder 6 im Pazifik, die Alliierten mit Berlin, Rom und Tokio – jeweils eine ganze Runde lang.',en:'That was a whole turn. Then the other powers move – in a real game the AI or your fellow players do that.<br><br>Goal of the game: the Axis wins with 8 victory cities in Europe or 6 in the Pacific, the Allies with Berlin, Rome and Tokyo – each held for a whole round.'},
   pre(){$('mInc').classList.remove('on');}}
 ]},
{id:'seaair',p:'J',icon:'②',
 name:{de:'See & Luft',en:'Sea & air'},
 desc:{de:'Transporter beladen, Landungen, Flugzeuge und Landeplätze, Flugzeugträger, U-Boote.',en:'Loading transports, amphibious landings, aircraft and landing spots, carriers, submarines.'},
 setup(){setWar('J','U');G.units=G.units.filter(u=>!(u.loc==='phi'&&u.o==='U'));
   G.units.push({id:G.nextId++,t:'inf',o:'U',loc:'phi',ml:1,dmg:0});
   for(const t of ['cv','ftr','ftr'])G.units.push({id:G.nextId++,t,o:'J',loc:'z_scs',ml:UT[t].m,dmg:0});tClean('J');endPurchase();},
 steps:[
  {t:{de:'Krieg zur See',en:'War at sea'},
   x:{de:'Du spielst <b>Japan</b> und greifst die <b>Philippinen</b> an – über das Meer.<br><br>Ein <b>Transporter</b> trägt zwei Landeinheiten, davon höchstens eine, die keine Infanterie ist (also z. B. Infanterie + Panzer).',en:'You play <b>Japan</b> and attack the <b>Philippines</b> – across the sea.<br><br>A <b>transport</b> carries two land units, at most one of which is not infantry (e.g. infantry + tank).'},
   focus:'z_ecs',hl:['phi']},
  {t:{de:'Transporter beladen',en:'Load the transport'},
   x:{de:'<b>Ziehe eine Infanterie aus Japan auf das Ostchinesische Meer</b> – dort wartet ein Transporter. Die Einheit steigt ein und wird mit „*“ markiert.',en:'<b>Drag one infantry from Japan onto the East China Sea</b> – a transport is waiting there. The unit boards and is marked with “*”.'},
   hl:['jap','z_ecs'],focus:'jap',done:()=>tCnt('J','inf',null,u=>!!u.onT)>=1,auto(){const u=tUnit('J','inf','jap');if(u)moveUnits([u.id],'z_ecs','combat');refresh();}},
  {t:{de:'Noch einen Panzer dazu',en:'Add a tank'},
   x:{de:'<b>Ziehe auch den Panzer aus Japan auf das Ostchinesische Meer.</b>',en:'<b>Also drag the tank from Japan onto the East China Sea.</b>'},
   hl:['jap','z_ecs'],done:()=>tCnt('J','arm',null,u=>!!u.onT)>=1,auto(){const u=tUnit('J','arm','jap');if(u)moveUnits([u.id],'z_ecs','combat');refresh();}},
  {t:{de:'Transporter fahren',en:'Move the transport'},
   x:{de:'Transporter und Schiffe ziehen 2 Felder (mit Marinebasis 3). <b>Ziehe den beladenen Transporter vom Ostchinesischen Meer ins Südchinesische Meer</b> – die Ladung fährt mit.',en:'Transports and ships move 2 spaces (3 from a naval base). <b>Drag the loaded transport from the East China Sea to the South China Sea</b> – the cargo comes along.'},
   hl:['z_ecs','z_scs'],focus:'z_scs',done:()=>G.units.some(t=>t.o==='J'&&t.t==='tr'&&t.loc==='z_scs'&&cargoOf(t).length),
   auto(){const t=G.units.find(t=>t.o==='J'&&t.t==='tr'&&cargoOf(t).length);if(t)moveUnits([t.id],'z_scs','combat');refresh();}},
  {t:{de:'Landung',en:'Amphibious landing'},
   x:{de:'Jetzt die Landung: <b>Ziehe die Einheiten vom Transporter (Bild mit „*“) auf die Philippinen.</b><br><br>Gelandete Truppen können sich nicht zurückziehen – sie kämpfen bis zum Ende.',en:'Now the landing: <b>drag the units from the transport (picture with “*”) onto the Philippines.</b><br><br>Landed troops cannot retreat – they fight to the end.'},
   hl:['z_scs','phi'],focus:'phi',done:()=>tCnt('J',null,'phi',u=>isLand(u))>=1,
   auto(){const t=G.units.find(t=>t.o==='J'&&t.t==='tr'&&t.loc==='z_scs'&&cargoOf(t).length);if(t){const c=cargoOf(t);for(const u of c)moveUnits([u.id],'phi','combat');}refresh();}},
  {t:{de:'Luftunterstützung',en:'Air support'},
   x:{de:'Flugzeuge greifen überall an, wo sie hinkommen – <b>aber sie müssen danach landen können</b>: in einem eigenen Gebiet, das du nicht erst in dieser Runde erobert hast, oder auf einem Flugzeugträger. Das Spiel zeigt nur Ziele an, von denen aus der Rückflug reicht.<br><br><b>Ziehe einen Jäger vom Flugzeugträger im Südchinesischen Meer auf die Philippinen.</b>',en:'Aircraft attack wherever they can reach – <b>but they must be able to land afterwards</b>: in a territory you owned at the start of the turn or on a carrier. The game only shows targets from which the return flight is possible.<br><br><b>Drag a fighter from the carrier in the South China Sea onto the Philippines.</b>'},
   hl:['z_scs','phi'],focus:'z_scs',done:()=>tCnt('J','ftr','phi')>=1,auto(){const u=tUnit('J','ftr','z_scs');if(u)moveUnits([u.id],'phi','combat');refresh();}},
  {t:{de:'Kampf',en:'Battle'},
   x:{de:'<b>Beende die Kampfbewegung</b> (oben) und <b>trage den Kampf aus</b> – entweder mit „Austragen“ oder „Alle automatisch austragen“ rechts.',en:'<b>End the combat move</b> (top) and <b>fight the battle</b> – with “Fight” or “Resolve all automatically” on the right.'},
   dom:'#bNext, #menubox [data-iact="go"], #phasebox [data-act="battle"], #phasebox [data-act="autobattles"], #battlebox [data-bact="round"], #battlebox [data-bact="close"]',
   done:()=>G.phase!=='combat'&&G.battles.every(b=>b.done),auto(){$('mMenu').classList.remove('on');if(G.phase==='combat')tGo();if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}tFinishBattles();refresh();}},
  {t:{de:'Weiter zur Nichtkampfbewegung',en:'On to non-combat move'},
   x:{de:'<b>Klicke oben auf „Weiter zur Nichtkampfbewegung“.</b>',en:'<b>Click “Continue to non-combat move” at the top.</b>'},
   dom:'#battlebox [data-bact="close"], #bNext',done:()=>G.phase==='noncombat',auto(){if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}tGo();}},
  {t:{de:'Landen',en:'Landing'},
   x:{de:'Der Jäger muss jetzt landen. Die eroberten Philippinen gehen nicht (erst in dieser Runde erobert).<br><br><b>Ziehe den Jäger zurück ins Südchinesische Meer</b> – auf den Flugzeugträger. Ein Träger nimmt <b>zwei</b> Flugzeuge auf. Ein beschädigter Träger (zwei Treffer) lässt keine Flugzeuge starten oder landen.',en:'The fighter must land now. The captured Philippines do not count (captured this round).<br><br><b>Drag the fighter back into the South China Sea</b> – onto the carrier. A carrier holds <b>two</b> aircraft. A damaged carrier (two hits) cannot launch or land aircraft.'},
   hl:['phi','z_scs'],focus:'phi',done:()=>tCnt('J','ftr','phi')===0&&!strandedAir('J').length,
   auto(){for(const u of G.units.filter(u=>u.o==='J'&&u.t==='ftr'&&u.loc==='phi'))moveUnits([u.id],'z_scs','noncombat');refresh();}},
  {t:{de:'U-Boote und Zerstörer',en:'Submarines and destroyers'},
   x:{de:'In der Philippinensee stehen ein amerikanisches U-Boot und ein Zerstörer.<br><br><b>U-Boote</b> greifen überraschend zuerst an (Treffer fallen sofort), können abtauchen und nicht auf Flugzeuge schießen. Flugzeuge können U-Boote nur treffen, wenn ein eigener <b>Zerstörer</b> mitkämpft – der Zerstörer hebt auch den Überraschungsangriff auf.',en:'In the Philippine Sea there are an American submarine and a destroyer.<br><br><b>Submarines</b> strike first by surprise (hits are removed immediately), can submerge and cannot fire at aircraft. Aircraft can only hit submarines if a friendly <b>destroyer</b> is in the battle – the destroyer also cancels the surprise strike.'},
   hl:['z_phs'],focus:'z_phs'},
  {t:{de:'Geschafft!',en:'Done!'},
   x:{de:'Du kannst Truppen über das Meer bringen, landen und Flugzeuge sicher einsetzen.<br><br>Tipp: Schiffe in einer Seezone mit feindlichen Schiffen kämpfen zuerst – erst danach darf gelandet werden.',en:'You can now move troops across the sea, land them and use aircraft safely.<br><br>Tip: ships in a sea zone with enemy ships fight first – only then may troops land.'}}
 ]},
{id:'advanced',p:'G',icon:'③',
 name:{de:'Fortgeschritten',en:'Advanced'},
 desc:{de:'Forschung, Nationalziele, Neutrale und Kriegserklärungen, Bombenangriffe, Alarmstart.',en:'Research, national objectives, neutrals and declarations of war, strategic bombing, scrambling.'},
 setup(){setWar('G','B');tClean('G');},
 steps:[
  {t:{de:'Fortgeschrittene Regeln',en:'Advanced rules'},
   x:{de:'Du spielst wieder <b>Deutschland</b>, diesmal im Krieg mit Großbritannien. Hier lernst du die Regeln, die ein Spiel entscheiden können.',en:'You play <b>Germany</b> again, this time at war with the United Kingdom. Here you learn the rules that can decide a game.'},
   pre(){if(!tBuyOpen())openBuy();}},
  {t:{de:'Forschung & Entwicklung',en:'Research & development'},
   x:{de:'Im Kaufmenü kaufst du <b>Forschungswürfel</b> (je 5 IPC). Jede gewürfelte 6 bringt einen Durchbruch: Du wählst eine Tabelle (Land & Produktion oder Luft & See) und würfelst eine Technologie aus – z. B. Raketen, Fallschirmjäger, Düsenjäger oder schwere Bomber. Sie wirkt sofort.',en:'In the purchase menu you buy <b>research dice</b> (5 IPC each). Every 6 rolled is a breakthrough: you choose a chart (Land & production or Air & sea) and roll a technology – e.g. rockets, paratroopers, jet fighters or heavy bombers. It takes effect at once.'},
   pre(){if(!tBuyOpen())openBuy();},dom:'#mBuy .res'},
  {t:{de:'Nationalziele',en:'National objectives'},
   x:{de:'Jede Macht hat <b>Nationalziele</b> – z. B. bestimmte Gebiete halten oder freie Seewege. Erfüllte Ziele bringen zusätzliche IPC beim Einkommen. Die Abrechnung nach jedem Zug zeigt, welche erfüllt sind und was noch fehlt.',en:'Every power has <b>national objectives</b> – e.g. holding certain territories or keeping sea lanes free. Completed objectives give extra IPC at income. The statement after each turn shows which are met and what is still missing.'},
   pre(){$('mBuy').classList.remove('on');},dom:'#order'},
  {t:{de:'Neutrale Länder',en:'Neutral countries'},
   x:{de:'<b>Klicke auf Schweden.</b> Gebiete mit „i“ sind neutral.',en:'<b>Click on Sweden.</b> Territories marked “i” are neutral.'},
   hl:['swe'],focus:'swe',done:()=>UI.sel==='swe',auto(){UI.sel='swe';refresh();}},
  {t:{de:'Neutrale und Kriegserklärungen',en:'Neutrals and declarations of war'},
   x:{de:'<b>Streng neutrale</b> Länder darf man angreifen – dann werden aber alle anderen streng neutralen Länder Gegner. <b>Freundlich neutrale</b> Länder schließen sich einer Seite an, wenn deren Truppen einmarschieren.<br><br>Wer eine Macht angreift, mit der er noch nicht im Krieg ist, erklärt ihr damit den Krieg. Manche Mächte (z. B. die USA) dürfen erst ab einer bestimmten Runde angreifen.',en:'<b>Strict neutrals</b> may be attacked – but then all other strict neutrals become hostile. <b>Friendly neutrals</b> join a side when its troops march in.<br><br>Attacking a power you are not yet at war with declares war on it. Some powers (e.g. the USA) may only attack from a certain round on.'},
   hl:['swe'],dom:'#selbox'},
  {t:{de:'Bombenangriff',en:'Strategic bombing'},
   x:{de:'Strategische Bomber können <b>Fabriken und Basen</b> bombardieren. Der Schaden senkt, wie viele Einheiten dort aufgestellt werden können, und muss teuer repariert werden.<br><br><b>Ziehe einen Strat. Bomber aus Deutschland nach Großbritannien.</b>',en:'Strategic bombers can bomb <b>factories and bases</b>. The damage lowers how many units can be placed there and has to be repaired at a cost.<br><br><b>Drag a strategic bomber from Germany to the United Kingdom.</b>'},
   pre(){if(G.phase==='purchase'){$('mBuy').classList.remove('on');endPurchase();refresh();}},hl:['ger','uk'],focus:'wger',
   done:()=>tCnt('G','bmb','uk')>=1,auto(){const u=tUnit('G','bmb','ger');if(u)moveUnits([u.id],'uk','combat');refresh();}},
  {t:{de:'Bomben werfen',en:'Drop the bombs'},
   x:{de:'<b>Beende die Kampfbewegung</b> („Trotzdem angreifen“, falls gewarnt) und <b>trage den Angriff auf Großbritannien aus</b>: „Bomben werfen“.<br><br>Zuerst schießt die Flak, dann können britische Jäger abfangen. Jeder Bomber, der durchkommt, richtet einen Würfelwurf Schaden an.',en:'<b>End the combat move</b> (“Attack anyway” if warned) and <b>resolve the attack on the United Kingdom</b>: “Drop bombs”.<br><br>Anti-aircraft fires first, then British fighters may intercept. Every bomber that gets through causes one die roll of damage.'},
   hl:['uk'],focus:'uk',dom:'#bNext, #menubox [data-iact="go"], #phasebox [data-act="battle"], #battlebox [data-bact="round"], #battlebox [data-bact="close"]',
   done:()=>G.phase!=='combat'&&G.battles.every(b=>b.done),auto(){$('mMenu').classList.remove('on');if(G.phase==='combat')tGo();if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}tFinishBattles();refresh();}},
  {t:{de:'Alarmstart',en:'Scramble'},
   x:{de:'Greifst du Schiffe in einer Seezone neben einer feindlichen <b>Luftwaffenbasis</b> an, kann der Verteidiger bis zu drei Jäger oder Takt. Bomber von dort <b>aufsteigen</b> lassen, die mitverteidigen. Das Spiel warnt dich vorher („Der Gegner kann eingreifen“).<br><br>Auch <b>Kamikaze</b> (Japan) und <b>Abfangjäger</b> beim Bombenangriff sind solche Eingriffe.',en:'If you attack ships in a sea zone next to an enemy <b>air base</b>, the defender may <b>scramble</b> up to three fighters or tactical bombers from there to help defend. The game warns you beforehand (“The enemy can intervene”).<br><br><b>Kamikaze</b> (Japan) and <b>interceptors</b> during bombing raids are such interventions too.'},
   pre(){if(tBattleOpen()){$('mBattle').classList.remove('on');UI.battle=null;}}},
  {t:{de:'Geschafft!',en:'Done!'},
   x:{de:'Damit kennst du die wichtigsten fortgeschrittenen Regeln. Alles im Detail steht im Handbuch („Menü → Spielregeln“).',en:'You now know the most important advanced rules. All the details are in the manual (“Menu → Rules”).'}}
 ]},
{id:'online',p:'G',icon:'④',
 name:{de:'Online-Partien',en:'Online games'},
 desc:{de:'Partie anlegen oder beitreten, öffentliche und private Partien, Verteidigen, Benachrichtigungen, 24-Stunden-Regel.',en:'Create or join a game, public and private games, defending, notifications, 24-hour rule.'},
 setup(){},
 steps:[
  {t:{de:'Gegen Menschen spielen',en:'Playing against people'},
   x:{de:'Mit einem Zugang kannst du gegen andere Menschen spielen – gleichzeitig (Live) oder als <b>Fernpartie</b>, bei der jeder zieht, wann er Zeit hat. Der Server merkt sich den Stand.',en:'With an account you can play against other people – at the same time (live) or as a <b>remote game</b> where everyone moves when they have time. The server keeps the game state.'}},
  {t:{de:'Online-Partien öffnen',en:'Open online games'},
   x:{de:'<b>Klicke oben rechts auf „Menü“</b> und dann auf <b>„Online-Partien“</b>.',en:'<b>Click “Menu” at the top right</b> and then <b>“Online games”</b>.'},
   dom:'#bMenu, #menubox [data-mact="online"]',done:()=>tMenuOpen()&&/Online/.test(($('menubox').querySelector('h2')||{}).textContent||''),auto(){showOnline();}},
  {t:{de:'Partie anlegen oder beitreten',en:'Create or join a game'},
   x:{de:'Hier siehst du deine Partien und <b>offene Partien</b> anderer Spieler.<br><br>Beim Anlegen wählst du: <b>öffentlich</b> (jeder Angemeldete kann beitreten) oder <b>privat</b> (nur mit Passwort, das du selbst festlegst). Für jede Macht bestimmst du: du, ein Mitspieler, offen oder KI. Ein Spieler kann auch <b>mehrere Mächte</b> übernehmen – z. B. die ganze Achse.<br><br>Wenn du startest, übernimmt die KI alle Plätze, die noch frei sind.',en:'Here you see your games and <b>open games</b> of other players.<br><br>When creating one you choose: <b>public</b> (anyone logged in may join) or <b>private</b> (password only, set by you). For every power you decide: you, a fellow player, open or AI. One player can also take <b>several powers</b> – e.g. the whole Axis.<br><br>When you start, the AI takes all seats that are still free.'},
   dom:'#menubox'},
  {t:{de:'Verteidigen und Würfel',en:'Defending and dice'},
   x:{de:'Wirst du angegriffen und bist online, entscheidest <b>du</b> als Verteidiger – Verluste, Alarmstart, Abtauchen. Beide sehen die Würfel live. Bist du nicht online, entscheidet die KI für dich.<br><br>Unter „Menü → Treffer entfernen“ kannst du festlegen, dass deine Verluste automatisch entfernt werden.',en:'If you are attacked and online, <b>you</b> decide as defender – casualties, scrambling, submerging. Both players see the dice live. If you are not online, the AI decides for you.<br><br>Under “Menu → Remove casualties” you can have your casualties removed automatically.'}},
  {t:{de:'Benachrichtigungen',en:'Notifications'},
   x:{de:'Schalte unter „Online-Partien“ die <b>Benachrichtigungen</b> ein (oder mit 🔔 in der Leiste unten). Dann meldet dein Gerät, sobald du am Zug bist – auch wenn das Spiel geschlossen ist. Auf iPhone und iPad: Seite zuerst über „Teilen → Zum Home-Bildschirm“ hinzufügen.',en:'Turn on <b>notifications</b> under “Online games” (or with 🔔 in the bar at the bottom). Your device then tells you as soon as it is your turn – even when the game is closed. On iPhone and iPad: first add the page via “Share → Add to Home Screen”.'},
   dom:'#menubox [data-push]'},
  {t:{de:'24-Stunden-Regel',en:'24-hour rule'},
   x:{de:'Wer am Zug ist und <b>24 Stunden</b> nichts macht, wird von der KI vertreten, damit die Partie weiterläuft. Öffnest du die Partie wieder (oder tippst auf „Zurückkehren“), bekommst du deinen Platz zurück.',en:'Whoever is up and does nothing for <b>24 hours</b> is replaced by the AI so the game keeps going. When you open the game again (or tap “Take my seat back”) you get your seat back.'}},
  {t:{de:'Geschafft!',en:'Done!'},
   x:{de:'Viel Spaß mit deinen Mitspielern! Tipp: Bei Farbsehschwäche hilft „Menü → Hilfe bei Farbsehschwäche“ – das gilt nur auf deinem Gerät.',en:'Have fun with your fellow players! Tip: with colour blindness, “Menu → Colour-blind aid” helps – it only applies to your device.'},
   pre(){$('mMenu').classList.remove('on');}}
 ]}
];

// ---- Ablauf ----
function tutProgress(){try{return JSON.parse(localStorage.getItem('g40-tut')||'{}');}catch(e){return {};}}
function tutStart(ci){const ch=TUT_CH[ci];if(!ch)return;
  if(!TUT.on){TUT.backup=G?saveStr():null;TUT.onlId=ONL.g?ONL.g.id:null;}
  onlLeave();$('mMenu').classList.remove('on','aside');$('mBuy').classList.remove('on');$('mBattle').classList.remove('on');$('mInc').classList.remove('on');UI.battle=null;
  TUT.on=true;TUT.ch=ci;TUT.i=-1;TUT.mem={};TUT.done=false;TUT.min=false;
  const pl=Object.fromEntries(ORDER.map(p=>[p,p===ch.p?'human':'ai']));
  newGame(DATA,pl);G.turn=ORDER.indexOf(ch.p);startTurn();G.tut=ch.id;UI.buyKey=G.round+'-'+G.turn;
  UI.sel=null;UI.pick={};UI.placing=null;UI.winShown=false;
  try{ch.setup();}catch(e){console.error(e);}
  refresh();render();tutStep(0);
  clearInterval(TUT.timer);TUT.timer=setInterval(tutTick,300);}
function tutStep(i){const ch=TUT_CH[TUT.ch];TUT.i=i;const s=ch.steps[i];if(!s){tutComplete();return;}
  try{s.pre&&s.pre();}catch(e){console.error(e);}
  UI.tutHL=s.hl||null;if(s.focus)focusLoc(s.focus);refresh();tutRender();}
function tutTick(){if(!TUT.on)return;const s=TUT_CH[TUT.ch].steps[TUT.i];
  document.querySelectorAll('.tuthl').forEach(e=>e.classList.remove('tuthl'));
  if(s&&s.dom)for(const sel of s.dom.split(','))document.querySelectorAll(sel.trim()).forEach(e=>{if(e.offsetParent!==null)e.classList.add('tuthl');});
  if(UI.tutHL)scheduleDraw();
  if(s&&s.done){let ok=false;try{ok=s.done();}catch(e){}if(ok)tutStep(TUT.i+1);}}
function tutComplete(){UI.tutHL=null;scheduleDraw();const p=tutProgress();p[TUT_CH[TUT.ch].id]=1;try{localStorage.setItem('g40-tut',JSON.stringify(p));}catch(e){}TUT.done=true;tutRender();}
function tutEnd(){clearInterval(TUT.timer);TUT.on=false;UI.tutHL=null;document.querySelectorAll('.tuthl').forEach(e=>e.classList.remove('tuthl'));
  const box=$('tutbox');if(box)box.remove();
  $('mMenu').classList.remove('on','aside');$('mBuy').classList.remove('on');$('mBattle').classList.remove('on');$('mInc').classList.remove('on');UI.battle=null;
  let b=TUT.backup;const oid=TUT.onlId;TUT.backup=null;TUT.onlId=null;
  if(b){try{useState(b);}catch(e){b=null;}}
  if(!b)newGame(DATA,Object.fromEntries(ORDER.map(p=>[p,POWERS[p].side==='X'?'human':'ai']))),startTurn();
  UI.sel=null;UI.pick={};UI.placing=null;refresh();render();
  if(TUT.fromSetup){TUT.fromSetup=false;showMenu('setup');return;} // aus dem Startfenster gekommen: dorthin zurück
  if(oid&&SRV.on)onlOpenGo(oid);else afterChange();}
function tutRender(){let box=$('tutbox');if(!box){box=document.createElement('div');box.id='tutbox';box.setAttribute('role','dialog');box.setAttribute('aria-live','polite');document.body.appendChild(box);}
  const ch=TUT_CH[TUT.ch],s=ch.steps[TUT.i],n=ch.steps.length;box.classList.toggle('min',TUT.min);
  if(TUT.done){const nx=TUT_CH[TUT.ch+1];
    box.innerHTML=`<div class="th"><span>${ch.icon} ${tx(ch.name)}</span><button data-tut="min" title="${L('Verkleinern')}">–</button></div><h3>${tx({de:'Kapitel geschafft!',en:'Chapter complete!'})} 🎉</h3><p>${tx(s?s.x:ch.steps[n-1].x)}</p>
      <div class="btns">${nx?`<button class="pri" data-tut="next">${tx({de:'Nächstes Kapitel: ',en:'Next chapter: '})}${tx(nx.name)}</button>`:''}<button data-tut="list">${tx({de:'Alle Kapitel',en:'All chapters'})}</button><button data-tut="end">${tx({de:'Zurück zu meinem Spiel',en:'Back to my game'})}</button></div>`;return;}
  const last=TUT.i===n-1;
  box.innerHTML=`<div class="th"><span>${ch.icon} ${tx(ch.name)} · ${tx({de:'Schritt',en:'Step'})} ${TUT.i+1}/${n}</span><button data-tut="min" title="${L('Verkleinern')}">–</button></div>
    <h3>${tx(s.t)}</h3><p>${tx(s.x)}</p>
    <div class="btns">${!s.done?`<button class="pri" data-tut="go">${last?tx({de:'Kapitel abschließen',en:'Finish chapter'}):tx({de:'Weiter',en:'Next'})} →</button>`:`<button data-tut="skip" title="${tx({de:'Diesen Schritt für mich erledigen',en:'Do this step for me'})}">${tx({de:'Für mich erledigen',en:'Do it for me'})}</button>`}<button data-tut="end" class="tq">${tx({de:'Tutorial beenden',en:'End tutorial'})}</button></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tut]');if(!b)return;const a=b.dataset.tut;e.stopPropagation();
  if(a==='go'){tutStep(TUT.i+1);}
  else if(a==='skip'){const s=TUT_CH[TUT.ch].steps[TUT.i];try{s.auto&&s.auto();}catch(err){console.error(err);}setTimeout(tutTick,50);}
  else if(a==='end'){tutEnd();}
  else if(a==='min'){TUT.min=!TUT.min;tutRender();}
  else if(a==='next'){tutStart(TUT.ch+1);}
  else if(a==='list'){if(b.dataset.from==='setup')TUT.fromSetup=true;else if(!TUT.on)TUT.fromSetup=false;showTutMenu();}
  else if(a==='start'){tutStart(+b.dataset.ch);}},true);
function showTutMenu(){const m=$('menubox'),pr=tutProgress();$('mMenu').classList.add('on');$('mMenu').classList.remove('aside');
  m.innerHTML=`<h2>${tx({de:'Tutorial',en:'Tutorial'})}</h2><p class="hint">${tx({de:'Geführte Übungspartien auf der echten Karte. Dein eigenes Spiel bleibt unverändert – danach geht es dort weiter.',en:'Guided practice games on the real map. Your own game is not changed – you return to it afterwards.'})}</p>
   <div class="tutlist">${TUT_CH.map((c,i)=>`<div class="tutch"><span class="ic">${c.icon}</span><div><b>${tx(c.name)}</b>${pr[c.id]?` <span class="ok">✓</span>`:''}<small>${tx(c.desc)}</small></div><button class="${i===0&&!pr[c.id]?'pri':''}" data-tut="start" data-ch="${i}">${tx({de:'Starten',en:'Start'})}</button></div>`).join('')}</div>
   <div class="btns">${TUT.fromSetup&&!TUT.on?`<button data-mact="setup">${tx({de:'Zurück',en:'Back'})}</button>`:`<button data-mact="close">${L('Schließen')}</button>`}</div>`;}
// Menü: Knopf „Tutorial“
{const sm=showMenu;showMenu=function(mode){sm(mode);
  if(mode==='setup'){const st=$('menubox').querySelector('.sufoot [data-mact="start"]');if(st&&!$('menubox').querySelector('.sufoot [data-tut="list"]'))st.insertAdjacentHTML ('beforebegin',`<button data-tut="list" data-from="setup">🎓 ${tx({de:'Tutorial',en:'Tutorial'})}</button>`);}
  if(!mode){const b=$('menubox').querySelector('.btns');if(b&&!b.querySelector('[data-tut="list"]'))b.insertAdjacentHTML('beforeend',`<button data-tut="list">🎓 ${tx({de:'Tutorial',en:'Tutorial'})}</button>`);}};}
// Hervorhebung von Gebieten auf der Karte
function drawTutHL(ctx){if(!TUT.on||!UI.tutHL)return;const z=UI.zoom,ph=(Math.sin(performance.now()/260)+1)/2;
  for(const id of UI.tutHL){const c=cellOf(id);if(!c)continue;const r=Math.max(22,Math.min(90,Math.sqrt(c.area)*0.5))*(1+0.1*ph);
    ctx.strokeStyle=`rgba(255,211,106,${0.5+0.5*ph})`;ctx.lineWidth=5/z;ctx.beginPath();ctx.arc(c.lx,c.ly,r,0,Math.PI*2);ctx.stroke();}}
