// ---------- Sprachen ----------
// Deutsch ist die Grundsprache. L('…') und L`…` übersetzen Texte der Oberfläche über das Wörterbuch I18N[LANG];
// Meldungen der Spielregeln (Kriegstagebuch, Schlachtberichte) bleiben im Spielstand deutsch und werden beim Anzeigen
// über Muster übersetzt (trMsg) – so können Mitspieler in verschiedenen Sprachen dieselbe Partie spielen.
const LANGS={de:'Deutsch',en:'English',es:'Español',it:'Italiano',pt:'Português',ru:'Русский',zh:'中文'};
const LOCALE={de:'de-AT',en:'en-GB',es:'es-ES',it:'it-IT',pt:'pt-BR',ru:'ru-RU',zh:'zh-CN'};
const I18N={};const I18P={};const I18T={};
// Weitere Sprachen: Werte in der Reihenfolge von I18K (null = wie Englisch), dazu die Tutorial-Texte (Schlüssel: englischer Text)
function i18nAdd(l,V,T){if(l!==LANG)return;const d={};I18K.forEach((k,i)=>{if(V[i]!=null)d[k]=V[i];});
  for(const k in I18N.en)if(d[k]==null)d[k]=I18N.en[k];I18N[l]=d;const p={};for(const k in I18P.en)p[k]=d[k];I18P[l]=p;I18T[l]=T;}
let LANG=(()=>{try{const v=localStorage.getItem('g40-lang');if(v&&LANGS[v])return v;}catch(e){}
  const n=((navigator.languages&&navigator.languages[0])||navigator.language||'de').slice(0,2).toLowerCase();return LANGS[n]?n:'en';})();
function setLang(l){try{localStorage.setItem('g40-lang',l);}catch(e){}location.reload();}
// Platzhalter: {0} Wert · {0|s} 's' wenn der Wert nicht leer ist · {0=sind:are|is} Auswahl nach Wert
function _fill(t,get){return t.replace(/\{(\d+)(?:=([^:}]*):([^|}]*)\|([^}]*)|\|([^}]*))?\}/g,(m,i,eq,a,b,pl)=>{const x=get(+i);
  if(eq!==undefined)return String(x)===eq?a:b;if(pl!==undefined)return x!==''&&x!=null&&x!==false?pl:'';return x;});}
function L(s,...v){
  if(Array.isArray(s)&&s.raw){const d=LANG!=='de'&&I18N[LANG];const t=d&&d[s.raw.join('{}')];
    if(t==null||t===false){let o=s[0];for(let i=0;i<v.length;i++)o+=v[i]+s[i+1];return o;}
    return _fill(t,i=>v[i]);}
  if(LANG==='de'||s==null)return s;const d=I18N[LANG];if(d&&d[s]!=null)return d[s];return trMsg(String(s));}
// Muster aus den Vorlagen der Spielregeln: '{}' steht für einen eingesetzten Wert
const _trCache=new Map();let _pats=null;
function _mkPats(){_pats=[];const P=I18P[LANG]||{};
  for(const k in P){const parts=k.split('{}');if(parts.length<2)continue;
    const re=new RegExp('^'+parts.map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('([\\s\\S]*?)')+'$');
    _pats.push([re,P[k],parts.join('').length]);}
  _pats.sort((a,b)=>b[2]-a[2]);}
function trArg(x){if(x===''||/^[\d\s.,+−\-–%/×]+$/.test(x))return x;const d=I18N[LANG];if(d&&d[x]!=null)return d[x];
  const t=trMsg(x,true);if(t!==x)return t;
  if(x.includes(', '))return x.split(', ').map(trArg).join(', ');
  if(x.includes(' & '))return x.split(' & ').map(trArg).join(' & ');
  return x;}
function trMsg(s,inner){if(LANG==='de'||typeof s!=='string'||!s)return s;const d=I18N[LANG];if(d&&d[s]!=null)return d[s];
  if(_trCache.has(s))return _trCache.get(s);if(!_pats)_mkPats();let out=s;
  let hit=false;for(const [re,t] of _pats){const m=re.exec(s);if(!m)continue;out=_fill(t,i=>trArg(m[i+1]));hit=true;break;}
  if(!hit&&!inner&&/ [+−=] /.test(s)){const ps=s.split(/(?= [+−=] )/);if(ps.length>1)out=ps.map(x=>trMsg(x,true)).join('');}
  if(_trCache.size>4000)_trCache.clear();_trCache.set(s,out);return out;}
// Namen in den Spieltabellen umstellen (Gebiete, Einheiten, Mächte, Technologien …)
function applyLangNames(){if(LANG==='de')return;const d=I18N[LANG]||{};const tr=x=>x!=null&&d[x]!=null?d[x]:x;
  for(const id in T){const t=T[id];if(!t||!t.name)continue;t.name=tr(t.name);if(t.vcName)t.vcName=tr(t.vcName);}
  for(const k in UT){UT[k].n=tr(UT[k].n);const ab=d['#s:'+UT[k].s];if(ab)UT[k].s=ab;}
  for(const k in POWERS)POWERS[k].n=tr(POWERS[k].n);
  for(const k in FAC)FAC[k].n=tr(FAC[k].n);
  for(const k in TECH){TECH[k].n=tr(TECH[k].n);TECH[k].d=tr(TECH[k].d);}
  for(const k in PHASE_N)PHASE_N[k]=tr(PHASE_N[k]);
  for(const k in SBR_NAME)SBR_NAME[k]=tr(SBR_NAME[k]);
  if(typeof M!=='undefined'&&M&&M.cells)for(const c of M.cells){if(c.name)c.name=tr(c.name);}}
// Feste Texte der Seite (shell.html) übersetzen
function i18nDOM(root){if(LANG==='de')return;const d=I18N[LANG]||{};document.documentElement.lang=LANG;
  const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){if(n.parentNode&&n.parentNode.nodeName==='SCRIPT')continue;const t=n.nodeValue,k=t.trim();if(k&&d[k]!=null)n.nodeValue=t.replace(k,d[k]);}
  for(const el of (root||document.body).querySelectorAll('[title],[aria-label],[placeholder]'))for(const a of ['title','aria-label','placeholder']){const v=el.getAttribute(a);if(v&&d[v]!=null)el.setAttribute(a,d[v]);}}

if(typeof document!=='undefined'&&LANG!=='de'){const ld=document.getElementById('loading');if(ld)ld.textContent={en:'Drawing the map …',es:'Dibujando el mapa …',it:'Disegno della mappa …',pt:'Desenhando o mapa …',ru:'Рисуем карту …',zh:'正在绘制地图 …'}[LANG]||'Drawing the map …';}
