// Bewegte Modelle: zeichnet die Figuren der Karte mit WebGL. Daten aus bild/3d/<Name>.bin (siehe modell3d.py).
// Maus: Figur unter dem Zeiger bewegt sich. Handy: erst nach dem Antippen von ▶, vorher wird nichts geladen. Heldenseite: läuft von selbst.
(function(){
var D=document,W=D.documentElement.dataset.bilder||'',RUHIG=matchMedia('(prefers-reduced-motion:reduce)').matches,SPAR=navigator.connection&&navigator.connection.saveData,MAUS=matchMedia('(hover:hover) and (pointer:fine)').matches;
if(!window.DecompressionStream||!window.fetch||location.protocol==='file:')return;
var probe=D.createElement('canvas').getContext('webgl');if(!probe)return;probe=null;
var NAME={'stand':'Stehen','walk':'Laufen','attack':'Angriff','spell':'Zauber','slam':'Bodenschlag','throw':'Wurf','victory':'Anrufung','channel':'Kanalisieren','spin':'Wirbel','birth':'Erscheinen','death':'Fallen'},ART=['stand','walk','attack','spell','slam','throw','victory','channel','spin','birth','death'];
// Name einer Folge der Karte -> Art der Bewegung, z. B. "Spell Slam" -> slam, "Attack Walk Stand Spin" -> spin, "Stand - 2" -> stand
function artVon(n){n=n.toLowerCase();var a=/^(?:spell|attack)\b.*\b(slam|throw|victory|channel|spin)$/.exec(n);return a?a[1]:n.split(' ')[0]}

var RAND=.05,YAW=-62*Math.PI/180,PITCH=14*Math.PI/180;
function T(s){var a=arguments;return ((window.TX||{})[s]||s).replace(/\{(\d)\}/g,function(m,n){return a[n]})}
function alle(s,r){return [].slice.call((r||D).querySelectorAll(s))}
function name(i){var t=i&&/bild\/modell\/([\w-]+-v3)\.webp/.exec(i.getAttribute('src')||'');return t&&t[1]}

// ---------------------------------------------------------------- Laden
var lager={};
function lade(n){return lager[n]||(lager[n]=fetch(W+'bild/3d/'+n+'.bin').then(function(r){if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}).then(function(b){
  var l=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),o=4+l,A={i4:Int32Array,f4:Float32Array,i2:Int16Array,u2:Uint16Array,i1:Int8Array,u1:Uint8Array};
  function f(x,t){return new A[t](b,o+x[0],x[1])}
  function spur(s,q){if(s){s.t=f(s[2],'i4');s.x=f(s[3],q?'i2':'f4');s.b=s.t.length?s.x.length/s.t.length:1}return s}
  m.knoten.forEach(function(k){spur(k[3].t);spur(k[3].r,1);spur(k[3].s)});
  m.teile.forEach(function(g){var p=f(g.p,'u2'),v=g.v=new Float32Array(p.length),i;for(i=0;i<p.length;i++)v[i]=g.lo[i%3]+p[i]/65535*g.w[i%3];
    g.n=f(g.n,'i1');g.g=f(g.g,'u1');g.i=f(g.i,'u2');g.uv=new Float32Array(f(g.uv,'i2')).map(function(x){return x/4096});spur(g.at)});
  m.teilchen.forEach(function(e){spur(e.rate);spur(e.sicht)});
  var tex={};m.teile.concat(m.teilchen).forEach(function(g){tex[g.tex]=1});
  return Promise.all(Object.keys(tex).map(function(t){return new Promise(function(ok,nein){var i=new Image();i.onload=function(){tex[t]=i;ok()};i.onerror=nein;i.src=W+'bild/3d/'+t})})).then(function(){m.tex=tex;return m})}).catch(function(x){delete lager[n];throw x}))}

// ---------------------------------------------------------------- Rechnen
// Wert einer Spur zur Zeit t innerhalb der Folge [a,b]; globale Folgen laufen für sich
function wert(s,t,a,b,uhr,glob,aus,vor){
  if(!s){for(var q=0;q<vor.length;q++)aus[q]=vor[q];return aus}
  var T=s.t,X=s.x,w=s.b,i,j,f=0,k;
  if(s[0]>=0){a=0;b=glob[s[0]]||1;t=uhr%b}
  var l=0,h=T.length;while(l<h){k=(l+h)>>1;if(T[k]<a)l=k+1;else h=k}
  if(l>=T.length||T[l]>b){for(k=0;k<vor.length;k++)aus[k]=vor[k];return aus}
  i=l;while(i+1<T.length&&T[i+1]<=b&&T[i+1]<=t)i++;
  j=i+1<T.length&&T[i+1]<=b&&t>T[i]?i+1:i;if(j!==i&&s[1])f=(t-T[i])/(T[j]-T[i]);
  if(w===4){var d=0;for(k=0;k<4;k++)d+=X[i*4+k]*X[j*4+k];d=d<0?-1:1;var n=0;for(k=0;k<4;k++){aus[k]=X[i*4+k]*(1-f)+d*X[j*4+k]*f;n+=aus[k]*aus[k]}n=1/Math.sqrt(n||1);for(k=0;k<4;k++)aus[k]*=n}
  else for(k=0;k<w;k++)aus[k]=X[i*w+k]*(1-f)+X[j*w+k]*f;
  return aus}
var NULL3=[0,0,0],EINS3=[1,1,1],RUHE=[0,0,0,1],EINS=[1];
function mal(a,b,o){for(var r=0;r<3;r++){var x=a[r*4],y=a[r*4+1],z=a[r*4+2];for(var c=0;c<4;c++)o[r*4+c]=x*b[c]+y*b[4+c]+z*b[8+c]+(c===3?a[r*4+3]:0)}return o}

var VS='attribute vec3 p;attribute vec2 u;attribute vec4 c;uniform vec4 k;uniform vec2 z;uniform vec2 b;varying vec2 v;varying vec4 f;varying float h;void main(){v=u;h=p.y*b.x+p.z*b.y;f=c;gl_Position=vec4((p.x-k.x)*k.z+z.x,(p.z-k.y)*k.w+z.y,p.y*.0004,1.);}',
    FS='precision mediump float;varying vec2 v;varying vec4 f;varying float h;uniform sampler2D t;uniform float m;void main(){if(h<-4.)discard;vec4 x=texture2D(t,v);if(m<.5)gl_FragColor=vec4(x.rgb*f.rgb,1.);else if(m<1.5){if(x.a*f.a<.5)discard;gl_FragColor=vec4(x.rgb*f.rgb,1.);}else if(m<2.5)gl_FragColor=vec4(x.rgb*f.rgb,1.)*x.a*f.a;else if(m<3.5)gl_FragColor=vec4(x.rgb*f.rgb*f.a,0.);else gl_FragColor=vec4(x.rgb*f.rgb*x.a*f.a,0.);}';

// ---------------------------------------------------------------- Eine Bühne = eine Leinwand, zeigt ein Modell zur Zeit
function Buehne(){
  var s=this,c=s.el=D.createElement('canvas'),g=s.gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true});
  c.className='lebendig';c.setAttribute('aria-hidden','true');s.dreh=0;s.neig=0;s.zoom=1;
  function sh(t,q){var x=g.createShader(t);g.shaderSource(x,q);g.compileShader(x);g.attachShader(p,x)}
  var p=g.createProgram();sh(g.VERTEX_SHADER,VS);sh(g.FRAGMENT_SHADER,FS);['p','u','c'].forEach(function(a,i){g.bindAttribLocation(p,i,a)});g.linkProgram(p);g.useProgram(p);
  s.u={};['k','z','m','b'].forEach(function(n){s.u[n]=g.getUniformLocation(p,n)});for(var i=0;i<3;i++)g.enableVertexAttribArray(i);
  g.enable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
  s.fb=g.createBuffer();s.fi=g.createBuffer();s.puffer=[];
  c.addEventListener('webglcontextlost',function(e){e.preventDefault();s.stopp();s.tot=1})}
Buehne.prototype={
  // Modell übernehmen; folge = feste Folge ('attack'), sonst Abwechslung
  zeig:function(m,folge){var s=this,g=s.gl;s.puffer.forEach(function(b){for(var k in b)if(k!=='tex')g.deleteBuffer(b[k])});for(var t in s.tex||{})g.deleteTexture(s.tex[t]);
    s.m=m;s.tex={};for(t in m.tex){var x=s.tex[t]=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,m.tex[t]);var i=m.tex[t],zwei=!(i.naturalWidth&(i.naturalWidth-1)||i.naturalHeight&(i.naturalHeight-1));
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);if(zwei){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}else{g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)}}
    s.puffer=m.teile.map(function(q){var b={p:g.createBuffer(),u:g.createBuffer(),c:g.createBuffer(),i:g.createBuffer()};g.bindBuffer(g.ARRAY_BUFFER,b.u);g.bufferData(g.ARRAY_BUFFER,q.uv,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,q.i,g.STATIC_DRAW);return b});
    s.pos=m.teile.map(function(q){return new Float32Array(q.v.length)});s.licht=m.teile.map(function(q){return new Float32Array(q.v.length/3*4)});s.alt=null;
    s.mat=m.knoten.map(function(){return new Float32Array(12)});s.teil=m.teilchen.map(function(){return {l:[],rest:0}});s.uhr=0;s.starte(folge||null)},
  arten:function(){var v={};this.m.folgen.forEach(function(f){v[artVon(f[0])]=1});return ART.filter(function(a){return v[a]})},
  // null = Abwechslung aus Stehen, Angriff und Zaubern
  starte:function(art){this.fest=art;this.nr=0;this.weiter()},
  weiter:function(){var s=this,f=s.m.folgen;function von(a){return f.filter(function(x){return artVon(x[0])===a})}
    var l=von(s.fest||'stand'),h=[];if(!s.fest){var a=von('attack'),z=[].concat(von('spell'),von('slam'),von('throw'),von('victory')),i;l=l.length?l:f;for(i=0;i<Math.max(l.length,z.length);i++){h.push(l[i%l.length]);if(a.length)h.push(a[i%a.length]);if(z.length)h.push(z[i%z.length]);else if(a.length)h.push(a[(i+1)%a.length])}l=h}
    if(!l.length)l=f;if(s.pos&&s.f)s.alt={pos:s.pos.map(function(p){return new Float32Array(p)}),seit:0};
    s.f=l[s.nr++%l.length];s.t=s.f[1];if(s.fest&&l.length>1)s.runde=1},
  schritt:function(dt){var s=this;s.uhr+=dt;s.t+=dt;if(s.alt&&(s.alt.seit+=dt)>160)s.alt=null;
    // Gefallene bleiben kurz liegen
    var halt=/^(death|birth)/i.test(s.f[0])?900:0;if(s.t>=s.f[2]+halt)s.weiter()},
  rechne:function(dt){var s=this,m=s.m,G=m.global_,a=s.f[1],b=s.f[2],t=Math.min(s.t,b),M=s.mat,q=[0,0,0,1],v=[0,0,0],k3=[1,1,1],R=new Float32Array(12),i,j;
    var cy=Math.cos(YAW+s.dreh),sy=Math.sin(YAW+s.dreh),cp=Math.cos(PITCH+s.neig),sp=Math.sin(PITCH+s.neig),Q=[cy,-sy,0,cp*sy,cp*cy,-sp,sp*sy,sp*cy,cp];
    m.knoten.forEach(function(k,n){var p=k[2],r=k[3],o=k[0]>=0?M[k[0]]:null;wert(r.r,t,a,b,s.uhr,G,q,RUHE);wert(r.t,t,a,b,s.uhr,G,v,NULL3);wert(r.s,t,a,b,s.uhr,G,k3,EINS3);
      var x=q[0],y=q[1],z=q[2],w=q[3],N=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
      if(k[1]){// zeigt immer zur Kamera: x nach vorn, y nach rechts, z nach oben
        var B=[-Q[3],Q[0],Q[6],-Q[4],Q[1],Q[7],-Q[5],Q[2],Q[8]],C=[],e,f;for(e=0;e<3;e++)for(f=0;f<3;f++)C[e*3+f]=B[e*3]*N[f]+B[e*3+1]*N[3+f]+B[e*3+2]*N[6+f];N=C;
        if(o){var g=Math.hypot(o[0],o[4],o[8]);var P=[o[0]*(p[0]+v[0])+o[1]*(p[1]+v[1])+o[2]*(p[2]+v[2])+o[3],o[4]*(p[0]+v[0])+o[5]*(p[1]+v[1])+o[6]*(p[2]+v[2])+o[7],o[8]*(p[0]+v[0])+o[9]*(p[1]+v[1])+o[10]*(p[2]+v[2])+o[11]];
          for(e=0;e<3;e++){for(f=0;f<3;f++)M[n][e*4+f]=N[e*3+f]*k3[f]*g;M[n][e*4+3]=P[e]-M[n][e*4]*p[0]-M[n][e*4+1]*p[1]-M[n][e*4+2]*p[2]}return}}
      for(i=0;i<3;i++){for(j=0;j<3;j++)R[i*4+j]=N[i*3+j]*k3[j];R[i*4+3]=p[i]+v[i]-R[i*4]*p[0]-R[i*4+1]*p[1]-R[i*4+2]*p[2]}
      if(o)mal(o,R,M[n]);else M[n].set(R)});
    var kn=[-.45,-.72,.55],kl=Math.hypot(kn[0],kn[1],kn[2]),rn=[.8,.25,.5],rl=Math.hypot(rn[0],rn[1],rn[2]),al=[0],mi=s.alt?Math.min(s.alt.seit/160,1):1;
    s.sicht=m.teile.map(function(g,n){var A=(g.at?wert(g.at,t,a,b,s.uhr,G,al,EINS)[0]:1)*g.a;if(A<.05)return 0;
      var H=g.gr.map(function(l){if(l.length===1)return M[l[0]];var o=new Float32Array(12),e;l.forEach(function(x){for(e=0;e<12;e++)o[e]+=M[x][e]/l.length});return o}),V=g.v,N=g.n,P=s.pos[n],L=s.licht[n],K=s.alt&&s.alt.pos[n],F=g.fa||EINS3,l=V.length/3,i,h,x,y,z,X,Y,Z;
      for(i=0;i<l;i++){h=H[g.g[i]];x=V[i*3];y=V[i*3+1];z=V[i*3+2];X=h[0]*x+h[1]*y+h[2]*z+h[3];Y=h[4]*x+h[5]*y+h[6]*z+h[7];Z=h[8]*x+h[9]*y+h[10]*z+h[11];
        x=N[i*3];y=N[i*3+1];z=N[i*3+2];var nx=h[0]*x+h[1]*y+h[2]*z,ny=h[4]*x+h[5]*y+h[6]*z,nz=h[8]*x+h[9]*y+h[10]*z,hell=1.1;
        if(!g.hell){var q0=Q[0]*nx+Q[1]*ny,q1=Q[3]*nx+Q[4]*ny+Q[5]*nz,q2=Q[6]*nx+Q[7]*ny+Q[8]*nz,ln=1/(Math.sqrt(q0*q0+q1*q1+q2*q2)||1);hell=.5+.72*Math.max(0,(q0*kn[0]+q1*kn[1]+q2*kn[2])*ln/kl)+.28*Math.max(0,(q0*rn[0]+q1*rn[1]+q2*rn[2])*ln/rl)}
        x=Q[0]*X+Q[1]*Y;y=Q[3]*X+Q[4]*Y+Q[5]*Z;z=Q[6]*X+Q[7]*Y+Q[8]*Z;
        if(K&&s.alt.voll&&s.alt.voll[n]){x=K[i*3]+(x-K[i*3])*mi;y=K[i*3+1]+(y-K[i*3+1])*mi;z=K[i*3+2]+(z-K[i*3+2])*mi}
        P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;L[i*4]=hell*F[0];L[i*4+1]=hell*F[1];L[i*4+2]=hell*F[2];L[i*4+3]=A}
      return A});
    if(s.alt&&!s.alt.voll)s.alt.voll=s.vorher;s.vorher=s.sicht;
    // Teilchen
    m.teilchen.forEach(function(e,n){var S=s.teil[n],v=e.v,h=M[e.k],r=(e.rate?wert(e.rate,t,a,b,s.uhr,G,al,[0])[0]:v[5]),an=(e.sicht?wert(e.sicht,t,a,b,s.uhr,G,al,EINS)[0]:1)>.05,d=dt/1000;
      S.l=S.l.filter(function(p){p.a+=d;p.v[2]-=v[3]*d;for(var i=0;i<3;i++)p.p[i]+=p.v[i]*d;return p.a<v[4]});if(!an)return;S.rest+=r*d;
      while(S.rest>=1&&S.l.length<200){S.rest--;var x=(Math.random()-.5)*v[6],y=(Math.random()-.5)*v[7],pv=m.knoten[e.k][2],w=Math.random()*6.283,l=Math.random()*v[2]*Math.PI/180,g=v[0]*(1+(Math.random()*2-1)*v[1]),r0=[Math.sin(l)*Math.cos(w)*g,Math.sin(l)*Math.sin(w)*g,Math.cos(l)*g];x+=pv[0];y+=pv[1];
        S.l.push({a:0,p:[h[0]*x+h[1]*y+h[2]*pv[2]+h[3],h[4]*x+h[5]*y+h[6]*pv[2]+h[7],h[8]*x+h[9]*y+h[10]*pv[2]+h[11]],v:[h[0]*r0[0]+h[1]*r0[1]+h[2]*r0[2],h[4]*r0[0]+h[5]*r0[1]+h[6]*r0[2],h[8]*r0[0]+h[9]*r0[1]+h[10]*r0[2]]})}});
    s.Q=Q},
  // quad = Lage des Standbilds auf der Leinwand in CSS-Pixeln (links, oben, Seite)
  male:function(){var s=this,g=s.gl,m=s.m,c=s.el,B=c.clientWidth,H=c.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(B*dpr),h=Math.round(H*dpr);if(!B||!H)return;
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.depthMask(true);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    var q=s.quad||[0,0,Math.min(B,H)],e=(1-2*RAND)*q[2]/m.rahmen[2]*s.zoom,mx=q[0]+q[2]/2,un=q[1]+q[2]*(1-RAND)-q[2]*(1-s.zoom)*.05;
    g.uniform4f(s.u.k,m.rahmen[0],m.rahmen[1],e*2/B,e*2/H);g.uniform2f(s.u.z,mx*2/B-1,1-un*2/H);
    var auf=s.f&&/^birth/i.test(s.f[0]);g.uniform2f(s.u.b,auf?s.Q[5]:0,auf?s.Q[8]:0);   // beim Bauen steigt der Turm aus dem Boden: Teile darunter nicht zeigen
    [0,1].forEach(function(durch){m.teile.forEach(function(t,n){if(!s.sicht[n]||(t.fm>1)!==!!durch)return;var b=s.puffer[n];g.depthMask(!durch);g.blendFunc(g.ONE,t.fm===2?g.ONE_MINUS_SRC_ALPHA:t.fm>2?g.ONE:g.ZERO);g.uniform1f(s.u.m,t.fm);g.bindTexture(g.TEXTURE_2D,s.tex[t.tex]);
      g.bindBuffer(g.ARRAY_BUFFER,b.p);g.bufferData(g.ARRAY_BUFFER,s.pos[n],g.DYNAMIC_DRAW);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);g.bindBuffer(g.ARRAY_BUFFER,b.u);g.vertexAttribPointer(1,2,g.FLOAT,false,0,0);g.bindBuffer(g.ARRAY_BUFFER,b.c);g.bufferData(g.ARRAY_BUFFER,s.licht[n],g.DYNAMIC_DRAW);g.vertexAttribPointer(2,4,g.FLOAT,false,0,0);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b.i);
      // Körper, der sich beim Sterben auflöst (zweite, durchscheinende Fassung): erst nur die Tiefe, sonst scheint sein Inneres durch
      if(t.fm===2&&t.at&&m.teile.some(function(o){return o.fm<2&&o.i.length===t.i.length&&o.v.length===t.v.length})){g.depthMask(true);g.colorMask(false,false,false,false);g.drawElements(g.TRIANGLES,t.i.length,g.UNSIGNED_SHORT,0);g.colorMask(true,true,true,true);g.depthMask(false)}
      g.drawElements(g.TRIANGLES,t.i.length,g.UNSIGNED_SHORT,0)})});
    m.teilchen.forEach(function(E,n){var l=s.teil[n].l,F=[],Q=s.Q;if(!l.length)return;l.forEach(function(p){var a=p.a/E.v[4],z=E.zeit||.5,i=a<z?0:1,f=a<z?a/z:(a-z)/(1-z||1);function misch(x,k,st){return x[i*st+k]*(1-f)+x[(i+1)*st+k]*f}
        var r=misch(E.gross,0,1),A=misch(E.alpha,0,1),R=misch(E.farbe,0,3),G=misch(E.farbe,1,3),B=misch(E.farbe,2,3),X=Q[0]*p.p[0]+Q[1]*p.p[1],Y=Q[3]*p.p[0]+Q[4]*p.p[1]+Q[5]*p.p[2],Z=Q[6]*p.p[0]+Q[7]*p.p[1]+Q[8]*p.p[2];
        [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(function(k){F.push(X+k[0]*r,Y,Z+k[1]*r,(k[0]+1)/2,(1-k[1])/2,R,G,B,A)})});
      g.depthMask(false);g.blendFunc(g.ONE,E.add?g.ONE:g.ONE_MINUS_SRC_ALPHA);g.uniform1f(s.u.m,E.add?4:2);g.bindTexture(g.TEXTURE_2D,s.tex[E.tex]);g.bindBuffer(g.ARRAY_BUFFER,s.fb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(F),g.DYNAMIC_DRAW);
      g.vertexAttribPointer(0,3,g.FLOAT,false,36,0);g.vertexAttribPointer(1,2,g.FLOAT,false,36,12);g.vertexAttribPointer(2,4,g.FLOAT,false,36,20);g.drawArrays(g.TRIANGLES,0,F.length/9)})},
  lauf:function(){var s=this;if(s.an)return;s.an=1;s.zuletzt=0;(function bild(z){if(!s.an)return;s.raf=requestAnimationFrame(bild);if(!s.zuletzt){s.zuletzt=z||0}var dt=Math.min(Math.max(z-s.zuletzt,0)||0,60);s.zuletzt=z||0;s.schritt(dt);s.rechne(dt);s.male()})(performance.now())},
  stopp:function(){this.an=0;cancelAnimationFrame(this.raf)}};

// ---------------------------------------------------------------- Leinwand genau über ein Standbild legen
function ueber(b,img,mehr){var p=img.parentNode,c=b.el;if(getComputedStyle(p).position==='static')p.style.position='relative';if(c.parentNode!==p)p.appendChild(c);
  var st=getComputedStyle(img),pl=parseFloat(st.paddingLeft)||0,w=img.offsetWidth-2*pl,h=img.offsetHeight-2*pl,q=Math.min(w,h),ax=q*mehr,ay=q*mehr;
  c.style.left=(img.offsetLeft-ax)+'px';c.style.top=(img.offsetTop-ay)+'px';c.style.width=(img.offsetWidth+2*ax)+'px';c.style.height=(img.offsetHeight+2*ay)+'px';b.quad=[ax+pl+(w-q)/2,ay+pl+(h-q)/2,q]}
// Ziehen dreht die Figur. Das Bild darunter darf der Browser dabei nicht selbst wegziehen, sonst bricht er die Bewegung ab.
function drehbar(b,el){var x=null,y;el.addEventListener('dragstart',function(e){e.preventDefault()});el.classList.add('drehbar');el.style.touchAction='pan-y';el.style.cursor='grab';el.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;x=e.clientX;y=e.clientY;el.setPointerCapture(e.pointerId);el.style.cursor='grabbing'});
  el.addEventListener('pointermove',function(e){if(x===null)return;b.dreh+=(e.clientX-x)*.011;b.neig=Math.max(-.2,Math.min(.75,b.neig+(e.pointerType==='mouse'?(e.clientY-y)*.006:0)));x=e.clientX;y=e.clientY});
  ['pointerup','pointercancel'].forEach(function(t){el.addEventListener(t,function(){x=null;el.style.cursor='grab'})})}
function leiste(b,el){el.textContent='';var l=[[null,T('Abwechselnd')]].concat(b.arten().map(function(a){return [a,T(NAME[a])]}));l.forEach(function(x){var k=D.createElement('button');k.type='button';k.className='knopf';k.textContent=x[1];k.setAttribute('aria-pressed',x[0]===b.fest);k.onclick=function(){b.starte(x[0]);alle('button',el).forEach(function(y){y.setAttribute('aria-pressed',y===k)})};el.appendChild(k)})}

// ---------------------------------------------------------------- Vorschau unter der Maus
if(MAUS&&!RUHIG){var vb=null,ziel=null,warte;
  function weg(){clearTimeout(warte);if(vb&&ziel){vb.stopp();ziel.classList.remove('lebt');vb.el.remove()}ziel=null}
  function bildZu(t){var s=t.closest('.sockel,.parade a,.tor,.figur');if(!s||s.closest('dialog.gross,.held'))return null;return alle('img',s).filter(name)[0]||null}
  D.addEventListener('mouseover',function(e){var i=e.target.closest?bildZu(e.target):null;if(i===ziel)return;weg();if(!i)return;ziel=i;
    warte=setTimeout(function(){lade(name(i)).then(function(m){if(ziel!==i)return;if(!vb||vb.tot)vb=new Buehne();vb.dreh=vb.neig=0;vb.zeig(m,null);if(m.folgen.some(function(f){return /^attack/i.test(f[0])}))vb.nr=1,vb.f=null,vb.weiter();
      ueber(vb,i,.2);vb.schritt(0);vb.rechne(0);vb.male();vb.lauf();i.classList.add('lebt')}).catch(function(){})},140)});
  D.addEventListener('mouseleave',weg);addEventListener('blur',weg);
  // die Heldenwahl der Startseite tauscht das Bild unter dem Zeiger aus
  new MutationObserver(function(l){if(ziel&&l.some(function(x){return x.target===ziel}))weg()}).observe(D.body,{subtree:true,attributes:true,attributeFilter:['src']})}

// ---------------------------------------------------------------- Große Ansicht
function Schau(sockel,knoepfe){var s=this,b=null,akt=null;s.zeig=function(img){var n=name(img);if(n&&n===akt)return;akt=n;knoepfe.textContent='';img.classList.remove('lebt');if(b){b.stopp();b.el.remove()}if(!n)return;sockel.classList.add('laedt');
    lade(n).then(function(m){if(akt!==n)return;if(!b||b.tot){b=new Buehne();drehbar(b,sockel)}b.dreh=b.neig=0;b.zoom=s.zoom||.8;b.zeig(m,RUHIG?'stand':null);ueber(b,img,s.mehr||.03);b.schritt(0);b.rechne(0);b.male();b.lauf();img.classList.add('lebt');leiste(b,knoepfe);s.b=b}).catch(function(){}).then(function(){if(akt===n)sockel.classList.remove('laedt')})};
  s.aus=function(){akt=null;if(b){b.stopp();b.el.remove()}sockel.classList.remove('laedt')};addEventListener('resize',function(){var i=sockel.querySelector('img.lebt');if(b&&i)ueber(b,i,s.mehr||.03)})}

// Galerie: vorhandenes Fenster, sonst eigenes anlegen
var d=D.querySelector('dialog.gross');
if(!d){d=D.createElement('dialog');d.className='gross';d.setAttribute('aria-label',T('Bewegte Ansicht'));d.innerHTML='<div class="sockel"><img alt=""></div><div class="text"><span><b></b><small></small></span><button class="knopf" data-zu>'+T('Schließen')+'</button></div>';D.body.appendChild(d);
  d.onclick=function(e){if(e.target===d)d.close()};d.querySelector('[data-zu]').onclick=function(){d.close()}}
var so=d.querySelector('.sockel'),im=so.querySelector('img'),kn=D.createElement('div');kn.className='folgen';kn.setAttribute('role','group');kn.setAttribute('aria-label',T('Bewegung'));so.after(kn);
var schau=new Schau(so,kn);new MutationObserver(function(){if(d.open&&im.getAttribute('src'))schau.zeig(im)}).observe(im,{attributes:true,attributeFilter:['src']});
new MutationObserver(function(){if(!d.open)schau.aus();else if(im.getAttribute('src'))schau.zeig(im)}).observe(d,{attributes:true,attributeFilter:['open']});
// ▶ auf jeder Figur, die nicht selbst ein Verweis oder Knopf ist
alle('.sockel').forEach(function(s){var i=alle('img',s).filter(name)[0];if(!i||s.closest('a,button,dialog,.held'))return;var k=D.createElement('button');k.type='button';k.className='abspielen';k.setAttribute('aria-label',T('{1} in Bewegung zeigen',i.alt||T('Modell')));k.title=T('In Bewegung zeigen');s.classList.add('hat-film');s.appendChild(k);
  function auf(){var h=s.parentNode.querySelector('h3,b');d.querySelector('b').textContent=i.alt;d.querySelector('small').textContent=T('Ziehen zum Drehen');d.querySelector('.sockel').className='sockel '+s.className.replace(/sockel|hat-film/g,'').trim();im.src=i.getAttribute('src');im.alt=i.alt;d.showModal()}
  s.onclick=auf});

// ---------------------------------------------------------------- Heldenseite: läuft von selbst, solange sie zu sehen ist
var hs=D.querySelector('.held>.sockel'),hi=hs&&alle('img',hs).filter(name)[0];
if(hi){var hk=D.createElement('div');hk.className='folgen';hk.setAttribute('role','group');hk.setAttribute('aria-label',T('Bewegung'));hs.after(hk);var rahmen=D.createElement('div');rahmen.className='held-bild';hs.before(rahmen);rahmen.appendChild(hs);rahmen.appendChild(hk);
  var h=new Schau(hs,hk);h.zoom=.86;h.mehr=.07;
  if(RUHIG||SPAR){var st=D.createElement('button');st.type='button';st.className='abspielen';st.setAttribute('aria-label',T('In Bewegung zeigen'));hs.appendChild(st);st.onclick=function(){st.remove();h.zeig(hi)}}
  else{if(hi.complete)h.zeig(hi);else hi.onload=function(){hi.onload=null;h.zeig(hi)};
    new IntersectionObserver(function(e){if(h.b)e[0].isIntersecting?h.b.lauf():h.b.stopp()}).observe(hs)}}
window.LEBENDIG={lade:lade,Buehne:Buehne,ueber:ueber};
})();
