(function(){
var D=document,W=D.documentElement.dataset.wurzel||'',B=D.documentElement.dataset.bilder||'';
// Texte für andere Sprachen stehen in texte.js (window.TX), siehe sprachen.py
function T(s){var a=arguments;return ((window.TX||{})[s]||s).replace(/\{(\d)\}/g,function(m,n){return a[n]})}
function alle(s,r){return [].slice.call((r||D).querySelectorAll(s))}
function zahl(n){return Math.floor(n).toLocaleString({de:'de-DE',es:'de-DE',en:'en-US',zh:'en-US',ko:'en-US'}[D.documentElement.lang.slice(0,2)]||'fr-FR')}
// Menü am Handy
var m=D.querySelector('.menue'),n=D.querySelector('.kopf nav');
if(m)m.onclick=function(){var o=n.classList.toggle('offen');m.setAttribute('aria-expanded',o)};
// Filter: Knöpfe je Gruppe (data-gruppe, data-wert) und Textsuche über data-suche
alle('[data-filter]').forEach(function(f){
  var ziel=D.getElementById(f.dataset.filter),teile=alle('[data-suche]',ziel),wahl={},feld=f.querySelector('input'),anz=D.querySelector('[data-anzahl="'+f.dataset.filter+'"]');
  function los(){var q=(feld?feld.value:'').trim().toLowerCase(),c=0;teile.forEach(function(t){var ok=t.dataset.suche.indexOf(q)>=0;for(var g in wahl)if(wahl[g]&&t.dataset[g]!==wahl[g])ok=false;t.hidden=!ok;if(ok)c++});
    alle('[data-abschnitt]',ziel).forEach(function(s){s.hidden=!s.querySelector('[data-suche]:not([hidden])')});
    if(anz)anz.textContent=c?(c===teile.length?T('Alle {1} {2}',c,anz.dataset.wort):T('{1} von {2} {3}',c,teile.length,anz.dataset.wort)):T('Nichts gefunden. Nimm einen Filter heraus oder ändere die Suche.')}
  alle('.knopf[data-gruppe]',f).forEach(function(b){b.onclick=function(){var g=b.dataset.gruppe,an=wahl[g]===b.dataset.wert;wahl[g]=an?'':b.dataset.wert;alle('.knopf[data-gruppe="'+g+'"]',f).forEach(function(x){x.setAttribute('aria-pressed',!an&&x===b)});los()}});
  if(feld)feld.oninput=los;los()});
// Gegner: Schwierigkeit und Spielerzahl
alle('[data-schwierigkeit]').forEach(function(b){b.onclick=function(){D.body.dataset.stufe=b.dataset.schwierigkeit;alle('[data-schwierigkeit]').forEach(function(x){x.setAttribute('aria-pressed',x===b)})}});
var sp=D.getElementById('spieler');
if(sp){var hp=alle('[data-hp]');hp.forEach(function(x){x.dataset.voll=x.textContent});
  sp.onchange=function(){var s=+sp.value,c=Math.sqrt((s+1)/8),g=s/7/c,b=(s+.5)/7.5,i=D.getElementById('spielerinfo');if(s===7)c=g=b=1;
    hp.forEach(function(x){x.textContent=s===7?x.dataset.voll:zahl(x.dataset.hp*(x.dataset.k==='b'?b:g))});
    i.textContent=s===7?T('Volle Stärke: 160 Gegner und 7 Anführer je Welle.'):T(s===1?'Mit {1} Spieler: etwa {2} Gegner je Welle, Leben der Gegner {3} %, Leben der Bosse {4} %.':'Mit {1} Spielern: etwa {2} Gegner je Welle, Leben der Gegner {3} %, Leben der Bosse {4} %.',s,Math.round(160*c),Math.round(g*100),Math.round(b*100))};sp.onchange()}
// Großansicht der Modelle mit Blättern
var d=D.querySelector('dialog.gross');
if(d){var jetzt=null,knopf=alle('[data-gross]');
  function zeig(b){jetzt=b;var i=b.querySelector('img'),z=d.querySelector('img');z.src=i.src;z.alt=i.alt;z.className=i.className;d.querySelector('b').textContent=b.querySelector('b').textContent;d.querySelector('small').textContent=b.querySelector('small').textContent}
  function weiter(r){var s=knopf.filter(function(b){return !b.hidden}),i=s.indexOf(jetzt);if(s.length)zeig(s[(i+r+s.length)%s.length])}
  knopf.forEach(function(b){b.onclick=function(){zeig(b);d.showModal()}});
  d.onclick=function(e){if(e.target===d)d.close()};
  d.querySelector('[data-zu]').onclick=function(){d.close()};d.querySelector('[data-vor]').onclick=function(){weiter(1)};d.querySelector('[data-zurueck]').onclick=function(){weiter(-1)};
  d.addEventListener('keydown',function(e){if(e.key==='ArrowRight')weiter(1);if(e.key==='ArrowLeft')weiter(-1)})}
// Suche: Fenster auf jeder Seite und Feld auf der Startseite
function finde(q,ziel,max){ziel.textContent='';q=q.trim().toLowerCase();if(q.length<2||!window.SUCHE)return;
  var r=SUCHE.filter(function(e){return e[0].toLowerCase().indexOf(q)===0}).concat(SUCHE.filter(function(e){return e[0].toLowerCase().indexOf(q)>0})).concat(SUCHE.filter(function(e){return e[0].toLowerCase().indexOf(q)<0&&e[1].toLowerCase().indexOf(q)>=0})).slice(0,max);
  if(!r.length){var p=D.createElement('p');p.textContent=T('Nichts gefunden. Die Namen sind englisch, wie in der Karte.');ziel.appendChild(p);return}
  r.forEach(function(e){var a=D.createElement('a'),x=D.createElement('span'),k=D.createElement('small');a.href=W+e[2];if(e[3]){var i=new Image();i.src=B+e[3];i.alt='';a.appendChild(i)}x.textContent=e[0];k.textContent=e[1];x.appendChild(k);a.appendChild(x);ziel.appendChild(a)})}
var s=D.getElementById('suche'),t=D.getElementById('treffer');if(s)s.oninput=function(){finde(s.value,t,18)};
var f=D.querySelector('.suchfenster');
if(f){var q=f.querySelector('input'),qt=f.querySelector('.treffer');q.oninput=function(){finde(q.value,qt,24)};
  function auf(){if(!f.open){f.showModal();q.select()}}
  alle('[data-suche-auf]').forEach(function(b){b.onclick=auf});
  f.onclick=function(e){if(e.target===f)f.close()};
  D.addEventListener('keydown',function(e){var a=D.activeElement;if(e.key==='/'&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){e.preventDefault();auf()}});
  q.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=qt.querySelector('a');if(a){e.preventDefault();location.href=a.href}}})}
// Befehl antippen = kopieren
alle('.befehl code').forEach(function(c){c.title=T('Antippen zum Kopieren');c.dataset.ok=T('kopiert');c.onclick=function(){var x=c.textContent;function ok(){c.classList.add('kopiert');setTimeout(function(){c.classList.remove('kopiert')},1400)}
  function alt(){var t=D.createElement('textarea');t.value=x;t.style.cssText='position:fixed;opacity:0';D.body.appendChild(t);t.select();try{if(D.execCommand('copy'))ok()}catch(e){}t.remove()}
  if(navigator.clipboard)navigator.clipboard.writeText(x).then(ok,alt);else alt()}});
// Sortierbare Tabelle
alle('table[data-sortierbar]').forEach(function(tb){var k=alle('thead th',tb),body=tb.tBodies[0];
  k.forEach(function(th,i){var b=th.querySelector('button');if(!b)return;b.onclick=function(){var ab=th.getAttribute('aria-sort')!=='descending';if(i===0)ab=th.getAttribute('aria-sort')==='ascending';k.forEach(function(x){x.removeAttribute('aria-sort')});th.setAttribute('aria-sort',ab?'descending':'ascending');
    alle('tr',body).sort(function(x,y){var a=x.cells[i].dataset.w,c=y.cells[i].dataset.w,z=isNaN(a)||isNaN(c)?String(a).localeCompare(c):a-c;return ab?-z:z}).forEach(function(r){body.appendChild(r)})}})});
// Zufällige Helden auf der Startseite
alle('.zufall').forEach(function(z){var k=alle('.figur',z);for(var i=k.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=k[i];k[i]=k[j];k[j]=x}k.forEach(function(x){z.appendChild(x)})});
// Abschnitte beim Scrollen sanft einblenden
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){D.documentElement.classList.add('js');
  var io=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting){x.target.classList.add('da');io.unobserve(x.target)}})},{rootMargin:'0px 0px -6% 0px'});
  alle('main>section,main>.block').forEach(function(x){io.observe(x)});
  setTimeout(function(){alle('main>section:not(.da),main>.block:not(.da)').forEach(function(x){var r=x.getBoundingClientRect();if(r.top<innerHeight)x.classList.add('da')})},400)}
// Sprache: Wahl merken, an derselben Stelle weiterlesen, Liste beim Klick daneben schließen
var sw=D.querySelector('.sprachwahl');
if(sw){alle('a',sw).forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('sprache',a.dataset.sprache)}catch(e){}a.href=a.href.split('#')[0]+location.search+location.hash})});
  D.addEventListener('click',function(e){if(!sw.contains(e.target))sw.open=false});sw.addEventListener('keydown',function(e){if(e.key==='Escape'){sw.open=false;sw.querySelector('summary').focus()}})}
// Sounds: ein Klang zur Zeit, noch einmal tippen hält ihn an, Lautstärke für alle
var tk=alle('[data-ton]'),au=null,an=null,laut=.6;try{laut=+(localStorage.getItem('laut')||.6)}catch(e){}
function still(){if(au)au.pause();if(an){an.classList.remove('an','fehler');an=null}}
tk.forEach(function(b){b.onclick=function(){var w=an===b;still();if(w)return;alle('audio').forEach(function(x){x.pause()});au=au||new Audio();au.src=b.dataset.ton;au.volume=laut;an=b;b.classList.add('an');au.onended=still;
  au.play().catch(function(f){if(f.name!=='AbortError'&&an===b){still();b.classList.add('fehler');b.title=T('Der Sound lässt sich gerade nicht abspielen.')}})}});
alle('audio').forEach(function(x){x.volume=laut;x.addEventListener('play',function(){still();alle('audio').forEach(function(y){if(y!==x)y.pause()})})});
var lr=D.getElementById('laut');if(lr){lr.value=laut*100;lr.oninput=function(){laut=lr.value/100;if(au)au.volume=laut;alle('audio').forEach(function(x){x.volume=laut});try{localStorage.setItem('laut',laut)}catch(e){}}}
// Nach oben
var h=D.querySelector('.hoch');if(h){h.onclick=function(){scrollTo({top:0})};addEventListener('scroll',function(){h.hidden=scrollY<900},{passive:true})}
})();
