// Turns nodes into page elements. Auto layout is the browser's own flexbox.
const view=$('#view'),world=$('#world'),pages=$('#live'),over=$('#over');let cam={x:0,y:0,z:1};
const origin=()=>{const r=view.getBoundingClientRect();return{x:r.left,y:r.top}},elOf=(i,row=0)=>{const l=[...world.querySelectorAll(`[data-id="${i}"]`)];return l.find(e=>rowOf(e)===row)||l[0]||null};
const paint=c=>!c||c==='none'?'':TOKENS.some(t=>t[0]===c)?`var(--${c})`:c,ic=n=>GLYPH[n]||'<rect x="4" y="4" width="16" height="16" rx="3"/>';
const flagsOf=row=>row?Object.keys(row).filter(k=>row[k]===1||row[k]===true):[];
const val=(n,k,x)=>{const own=x?.row._own?.[n.id];if(own&&k in own)return own[k];if(n.when&&x)for(const f of x.flags)if(n.when[f]&&k in n.when[f])return n.when[f][k];return n[k]};
function render(n,up,x){
 const v=k=>val(n,k,x);if(n.showIf&&x&&!x.row[n.showIf])return null;if(v('hide')&&!sel.includes(n.id))return null;
 const e=el('div','n t-'+n.type);e.dataset.id=n.id;const s=e.style,flow=flows(up)&&!n.abs,text=n.type==='text',W=v('w')??(text||n.type==='icon'?'hug':100),H=v('h')??(text||n.type==='icon'?'hug':100);
 if(v('hide'))s.opacity=.25;else if(v('opacity')!==undefined&&v('opacity')!==100)s.opacity=v('opacity')/100;
 if(flow){const row=up.layout==='row',main=row?W:H,cross=row?H:W;s.position='relative';
  s.flex=main==='fill'?'1 1 0':n.shrink?'0 1 auto':'0 0 auto';if(main==='fill'||n.shrink)s[row?'minWidth':'minHeight']=0;if(typeof main==='number')s[row?'width':'height']=main+'px';
  if(cross==='fill')s.alignSelf='stretch';else{if(typeof cross==='number')s[row?'height':'width']=cross+'px';if(!row&&W==='hug')s.maxWidth='100%';if(n.self)s.alignSelf=n.self==='start'?'flex-start':n.self==='end'?'flex-end':n.self}
 }else{s.position='absolute';s.top=(n.y||0)+'px';const pin=n.pin||'l';if(pin!=='r')s.left=(n.x||0)+'px';if(pin!=='l')s.right=(n.r||0)+'px';if(pin!=='lr')s.width=typeof W==='number'?W+'px':W==='fill'?'100%':'max-content';s.height=typeof H==='number'?H+'px':H==='fill'?'100%':'auto'}
 const f=paint(v('fill'));if(f)s.background=f;const r=n.radius;if(r)s.borderRadius=Array.isArray(r)?r.map(a=>a+'px').join(' '):r+'px';if(n.stroke&&n.strokeW)s.boxShadow=`inset 0 0 0 ${n.strokeW}px ${paint(n.stroke)}`;if(n.shadow)s.boxShadow=[s.boxShadow,SHADOW[n.shadow]].filter(Boolean).join(',');if(n.clip)s.overflow='hidden';
 if(text){const t=n.bind&&x?x.row[n.bind]:n.text;if(n.bind&&x&&!t)return null;e.textContent=t??'';s.fontSize=v('size')+'px';s.fontWeight=v('weight')||400;s.lineHeight=(v('lh')||Math.round(v('size')*1.27))+'px';s.color=paint(v('color')||'ink');if(n.track)s.letterSpacing=n.track+'px';if(n.talign)s.textAlign=n.talign;
  if(n.lines===1){s.whiteSpace='nowrap';s.overflow='hidden';s.textOverflow='ellipsis'}else if(n.lines>1){s.display='-webkit-box';s.webkitBoxOrient='vertical';s.webkitLineClamp=n.lines;s.overflow='hidden';s.whiteSpace='pre-wrap'}else s.whiteSpace='pre-wrap'}
 else if(n.type==='icon'){s.width=s.height=(n.size||18)+'px';s.color=paint(v('color')||'text');e.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n.line||1.7}" stroke-linecap="round" stroke-linejoin="round">${ic(n.icon)}</svg>`}
 else if(n.type==='live'){}else if(n.type==='image'){const i=el('img','',e);i.src=(n.src||'').replace('{theme}',dark?'dark':'light');i.alt=n.name;i.draggable=false;i.style.objectFit=n.fit||'cover';if(n.fit==='top')i.style.cssText='object-fit:cover;object-position:top'}
 else{const lay=n.type==='list'?'col':n.layout;if(lay&&lay!=='none'){s.display='flex';s.flexDirection=lay==='row'?'row':'column';s.gap=(n.gap||0)+'px';s.padding=(n.pad||[0,0,0,0]).map(a=>a+'px').join(' ');s.alignItems={start:'flex-start',center:'center',end:'flex-end',baseline:'baseline'}[n.align||'start'];s.justifyContent={start:'flex-start',center:'center',end:'flex-end',between:'space-between'}[n.justify||'start'];if(n.wrap)s.flexWrap='wrap'}
  if(n.type==='list'){const c=n.children[0];if(c)n.rows.forEach((row,i)=>{const k=render(c,n,{row,flags:flagsOf(row),i});if(!k)return;k.dataset.row=i;if(n.rule&&(i<n.rows.length-1||n.ruleLast)){const l=el('div','rule',k);l.style.left=(n.ruleL||0)+'px';l.style.right=(n.ruleR||0)+'px';l.style.background=paint(n.rule)}e.append(k)})}
  else for(const c of n.children){const k=render(c,n,x);if(k)e.append(k)}}
 if(n.css)s.cssText+=';'+String(n.css).replace(/[<>{}]/g,'');return e}
function shell(n){const w=el('div','top'+(n.star?' star':''));w.dataset.top=n.id;w.style.left=(n.x||0)+'px';w.style.top=(n.y||0)+'px';const e=render({...n,x:0,y:0,pin:'l'},null,null);if(e){e.style.position='relative';e.style.left=e.style.top='';w.append(e)}return w}
function draw(){mirror();document.documentElement.className=dark?'dark':'';world.textContent='';world.classList.toggle('lines',lines_());for(const n of page.nodes)world.append(shell(n));marks();pages.querySelectorAll('iframe').forEach(themed)}
function redraw(i){mirror();const n=rootOf(i),o=world.querySelector(`[data-top="${n.id}"]`);if(o)o.replaceWith(shell(n));marks()}
const refresh=()=>{draw();panels()};

// Prototypes: real pages in a frame. They live in a layer of their own, because a page starts over when its element moves. Until one is played, a click goes to the board.
let playing=null;
function prototypes(){const seen=new Set();world.querySelectorAll('.t-live').forEach(e=>{const i=e.dataset.id,n=node(i),b=boxOf(e);seen.add(i);let f=pages.querySelector(`[data-live="${i}"]`);
  if(!f){f=el('iframe','',pages);f.dataset.live=i;f.title=n.name;f.onload=()=>{themed(f);f.classList.add('ready');f.contentWindow?.addEventListener('keydown',k=>{if(k.key==='Escape'&&playing===i)play(null)})}}
  if(f.dataset.src!==n.src){f.classList.remove('ready');f.dataset.src=n.src;f.src=n.src}
  Object.assign(f.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px',borderRadius:getComputedStyle(e).borderRadius});f.classList.toggle('on',playing===i);f.tabIndex=playing===i?0:-1});
 pages.querySelectorAll('iframe').forEach(f=>{if(!seen.has(f.dataset.live)){if(playing===f.dataset.live)playing=null;f.remove()}})}
const themed=f=>{try{f.contentDocument.documentElement.classList.toggle('dark',dark)}catch{}};
function play(i){const was=playing;playing=i;if(i){sel=[];hot=null;guides=[];state=''}marks();panels();if(i)pages.querySelector(`[data-live="${i}"]`)?.focus();else if(was)document.activeElement?.blur?.()}

// Everything around the design: names, selection, handles, guides, comments. Drawn in screen units.
let guides=[],hot=null,band=null,drop=null;
function rect(i,row){const e=elOf(i,row);if(!e)return null;const a=e.getBoundingClientRect(),o=origin();return{x:a.left-o.x,y:a.top-o.y,w:a.width,h:a.height}}
function box(cls,r,p=over){const e=el('div',cls,p);Object.assign(e.style,{left:r.x+'px',top:r.y+'px',width:Math.max(0,r.w)+'px',height:Math.max(0,r.h)+'px'});return e}
function marks(){over.textContent='';if(!page)return;prototypes();over.classList.toggle('linked',!!sel.length&&sel.every(linked));
 for(const n of page.nodes){const r=rect(n.id);if(!r||r.x+r.w<-50||r.y>view.clientHeight+50)continue;const e=el('div','name'+(sel.includes(n.id)?' on':'')+(n.type==='live'?' live':''),over);if(n.type==='live')e.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${UI.live}</svg>`;e.dataset.name=n.id;e.style.left=r.x+'px';e.style.top=r.y+'px';el('span','',e).textContent=(n.star?'★ ':'')+n.name;e.style.maxWidth=Math.max(60,r.w+GAP*cam.z-8)+'px';if(n.type==='live'){const b=button(playing===n.id?'Done':'Play',()=>play(playing===n.id?null:n.id));b.title=playing===n.id?'Back to the board  Esc':'Use the prototype  Double-click';e.append(b)}}
 if(hot&&!sel.includes(hot.id)){const r=rect(hot.id,hot.row);if(r)box('hover-on'+(linked(hot.id)?' linked':''),r)}
 for(const i of sel){const n=node(i),all=world.querySelectorAll(`[data-id="${i}"]`);if(state!=='_own'){all.forEach(e=>{const k=rowOf(e);if(all.length>1&&!rowsOf(i).includes(k))box('twin',rect(i,k))});for(const j of alike(i))if(!sel.includes(j))world.querySelectorAll(`[data-id="${j}"]`).forEach(e=>box('twin',rect(j,rowOf(e))))}for(const k of rowsOf(i))if(k!==selRow){const r=rect(i,k);if(r)box('pick',r)}const r=rect(i,selRow);if(!r)continue;box('pick',r);const up=upOf(i);if(flows(up)&&pickCount()===1){const u=rect(up.id,selRow);if(u)box('up',u)}
  if(pickCount()===1&&!n.lock&&!(drag&&drag.on&&drag.k==='move')){for(const h of ['n','s','w','e','nw','ne','sw','se']){const x=h.includes('w')?0:h.includes('e')?1:.5,y=h.includes('n')?0:h.includes('s')?1:.5,b=el('div','h '+h+(h.length===1?' edge':''),over);b.dataset.h=h;if(h.length===1){const v=h==='e'||h==='w';Object.assign(b.style,{left:r.x+(v?x*r.w-4:4)+'px',top:r.y+(v?4:y*r.h-4)+'px',width:(v?8:Math.max(0,r.w-8))+'px',height:(v?Math.max(0,r.h-8):8)+'px'})}else{b.style.left=r.x+x*r.w+'px';b.style.top=r.y+y*r.h+'px'}}
   const t=el('div','size',over);t.textContent=Math.round(r.w/cam.z)+' × '+Math.round(r.h/cam.z);t.style.left=r.x+r.w/2+'px';t.style.top=r.y+r.h+8+'px'}}
 if(pickCount()>1){const l=sel.flatMap(i=>rowsOf(i).map(r=>rect(i,r))).filter(Boolean);if(l.length){const x=Math.min(...l.map(r=>r.x)),y=Math.min(...l.map(r=>r.y));box('pick many',{x,y,w:Math.max(...l.map(r=>r.x+r.w))-x,h:Math.max(...l.map(r=>r.y+r.h))-y})}}
 for(const g of guides){const e=box(g.t==='gap'?'gap '+g.d:'guide',g);if(g.n!==undefined)el('span','',e).textContent=g.n}
 if(drop)box('drop',drop);if(band)box('band',band);pins();placeNote()}
// Outlines: the edge of every frame and piece, without colours. Kept in this browser, as light and dark are.
const lines_=()=>{try{return!!localStorage.lines}catch{return false}},outline=()=>{try{localStorage.lines=lines_()?'':1}catch{}refresh()};
const place=()=>{view.style.setProperty('--hair',1/cam.z+'px');world.style.transform=pages.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;cams[page.id]=cam;try{localStorage.cams=JSON.stringify(cams)}catch{}const z=$('#zoom');if(z)z.textContent=Math.round(cam.z*100)+'%';marks()};
const zoomTo=(z,x=view.clientWidth/2,y=view.clientHeight/2)=>{z=Math.min(8,Math.max(.05,z));cam={x:x-(x-cam.x)*z/cam.z,y:y-(y-cam.y)*z/cam.z,z};place()};
// Bring what is picked into sight, moving as little as possible.
function reveal(){const l=sel.map(i=>rect(i,selRow)).filter(Boolean);if(!l.length)return;const m=48,x=Math.min(...l.map(r=>r.x)),y=Math.min(...l.map(r=>r.y)),X=Math.max(...l.map(r=>r.x+r.w)),Y=Math.max(...l.map(r=>r.y+r.h)),W=view.clientWidth,H=view.clientHeight-40,go=(a,b,s)=>b-a>s-2*m?(a>s-160?m-a:0):a<m?m-a:b>s-m?s-m-b:0,dx=go(x,X,W),dy=go(y,Y,H);if(dx||dy){cam.x+=dx;cam.y+=dy;place()}}
function fit(ids){const l=(ids?.length?ids:page.nodes.map(n=>n.id)).map(i=>rect(i,selRow)).filter(Boolean);if(!l.length){cam={x:60,y:60,z:1};return place()}const x=Math.min(...l.map(r=>r.x)),y=Math.min(...l.map(r=>r.y)),w=Math.max(...l.map(r=>r.x+r.w))-x,h=Math.max(...l.map(r=>r.y+r.h))-y,W=view.clientWidth,H=view.clientHeight,z=Math.min(ids?3:1.25,Math.max(.05,Math.min((W-90)/(w/cam.z),(H-110)/(h/cam.z)))),wx=(x-cam.x)/cam.z,wy=(y-cam.y)/cam.z;cam={z,x:(W-w/cam.z*z)/2-wx*z,y:Math.max(56,(H-h/cam.z*z)/2)-wy*z};place()}
