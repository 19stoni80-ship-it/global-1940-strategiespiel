// KI-gegen-KI-Testlauf in Node: node tools/sim.js [Runden]
// Lädt Karte, Regelkern und KI, spielt die angegebene Zahl an Runden und gibt Stände aus.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['data2.js', 'mapgen2.js', 'engine.js', 'ai.js']
  .map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'))
  .join('\n').split('\n').filter(l => !l.includes('module.exports')).join('\n');
const runner = `
const DD={POLYS,DOTS,LANDS,SEAS,EXTRA_LINKS,NO_LINKS,CANALS};const M=buildMap(DD,3.6);initStatic(M,DD);
const players={};for(const p of ORDER)players[p]='ai';
newGame(DD,players);startTurn();
const R=ROUNDS;let steps=0;
while(G.round<=R&&!G.winner&&steps<8000){aiPhase(cur());steps++;
 if(G.turn===0&&G.phase==='purchase')console.log('Runde '+G.round+': '+ORDER.map(p=>p+' '+G.ipc[p]+'/'+incomeOf(p)).join('  '));}
console.log('Sieger:',G.winner||'keiner');`;
vm.runInNewContext(src + runner.replace('ROUNDS', +(process.argv[2] || 5)), { console, Math, JSON });
