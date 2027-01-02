// The document: pages of nodes. Every change goes through change(), so undo, saving and drawing stay in one place.
const $=s=>document.querySelector(s),el=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;if(p)p.append(e);return e},copyOf=o=>JSON.parse(JSON.stringify(o)),uid=()=>'n'+Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,6);
let doc={pages:[]},page=null,sel=[],selRow=0,state='',past=[],next=[],dark=false,ready=false,seen=[],comments=[],base={},heard=0,cams={},closed={},hiding={};
const IX=new Map();
function index(){IX.clear();for(const p of doc.pages)(function walk(l,up){for(const n of l){IX.set(n.id,{n,up,page:p});if(n.children)walk(n.children,n)}})(p.nodes,null)}
const node=i=>IX.get(i)?.n,upOf=i=>IX.get(i)?.up||null,siblings=i=>{const x=IX.get(i);return x?x.up?x.up.children:x.page.nodes:[]},picked=()=>sel.map(node).filter(Boolean);
const chain=i=>{const l=[];for(let n=node(i);n;n=upOf(n.id))l.unshift(n);return l},rootOf=i=>chain(i)[0],inside=(i,up)=>chain(i).slice(0,-1).some(n=>n.id===up);
const listOf=i=>chain(i).reverse().find(n=>n.type==='list'&&n.id!==i)||null,flows=n=>!!n&&(n.type==='list'||n.layout==='row'||n.layout==='col'),holds=n=>!!n&&(n.type==='frame'||n.type==='list');
// Connected: a list, its row and all that is in it. One change goes to every row.
const linked=i=>node(i)?.type==='list'||!!listOf(i);
// The same piece in several rows of a list counts as several picks. It holds only for this selection.
let rowPicks={key:'',of:{}};const pickKey=()=>sel.join()+'|'+selRow,rowsOf=i=>rowPicks.key===pickKey()&&rowPicks.of[i]||[selRow],pickCount=()=>sel.reduce((n,i)=>n+rowsOf(i).length,0),withRow=(r,f)=>{const was=selRow;selRow=r;try{return f()}finally{selRow=was}};
// Pieces that are the same thing elsewhere in the frame: the same name in the same kind of place, or neighbours built the same way.
const builtLike=(a,b)=>['size','weight','radius','h','layout','gap'].every(k=>a[k]===b[k])&&JSON.stringify(a.pad)===JSON.stringify(b.pad);
function isAlike(a,b){if(a.type!==b.type)return false;const p=upOf(a.id),q=upOf(b.id);if(!p||!q)return false;
 if(a.name===b.name){if(p.name===q.name)return true;const g=upOf(p.id),h=upOf(q.id);return!!g&&!!h&&g.name===h.name&&builtLike(a,b)}
 return a.type==='frame'&&flows(p)&&p.name===q.name&&builtLike(a,b)&&a.children.length>0&&a.children.length===b.children.length&&a.children.every((c,i)=>c.type===b.children[i].type&&c.name===b.children[i].name)}
function alike(i){const n=node(i),root=n&&rootOf(i),out=[];if(!n||n===root)return out;(function walk(l){for(const m of l){if(m.lock&&!inside(i,m.id))continue;if(m!==n&&!inside(m.id,i)&&!inside(i,m.id)&&isAlike(n,m))out.push(m.id);if(m.children)walk(m.children)}})(root.children);return out}
// In Frame, what changes about a picked piece changes for everything alike. Places, texts and structure stay each one's own.
const OWN=['id','type','name','children','rows','props','x','y','r','pin','abs','text','bind','showIf','of','v','lock','star','layout','css','when'];let watched=[];
const plain=n=>{const{children,rows,...k}=n;return copyOf(k)};
const watch=()=>{watched=state==='_own'?[]:sel.filter(node).map(i=>({i,up:upOf(i)?.id,was:plain(node(i)),to:alike(i)}))};
function mirror(){if(state==='_own')return;for(const w of watched){const n=node(w.i);if(!n||upOf(w.i)?.id!==w.up||n.abs!==w.was.abs)continue;
  const keys=[...new Set([...Object.keys(w.was),...Object.keys(n)])].filter(k=>!OWN.includes(k)&&JSON.stringify(w.was[k])!==JSON.stringify(n[k])),flags=o=>Object.keys(o||{}).sort().join(),turned=JSON.stringify(w.was.when)!==JSON.stringify(n.when);if(!keys.length&&!turned)continue;
  for(const j of w.to){const m=node(j);if(!m)continue;const same=flags(m.when)===flags(w.was.when);
   for(const k of keys){if(n[k]===undefined)delete m[k];else m[k]=copyOf(n[k]);if(!state&&STATED.includes(k)){for(const f in m.when||{})delete m.when[f][k];for(const r of listOf(j)?.rows||[])if(r._own?.[j])delete r._own[j][k]}}
   if(state&&turned&&same&&listOf(j)){if(n.when)m.when=copyOf(n.when);else delete m.when}prune(m)}
  w.was=plain(n)}}
const topmost=l=>l.filter(i=>!l.some(j=>j!==i&&inside(i,j)));
// Nothing on a page lies on top of something else when it arrives: it goes to the right of `after`, or to the next free spot.
const GAP=58,sizeOf=n=>({w:typeof n.w==='number'?n.w:402,h:typeof n.h==='number'?n.h:874});
function settle(p,n){const a=n.after&&p.nodes.find(o=>o.id===n.after);delete n.after;if(a){n.x=(a.x||0)+sizeOf(a).w+GAP;n.y=a.y||0}n.x??=0;n.y??=0;
 const s=sizeOf(n);for(let k=0;k<200;k++){const o=p.nodes.find(o=>o!==n&&n.x<(o.x||0)+sizeOf(o).w&&n.x+s.w>(o.x||0)&&n.y<(o.y||0)+sizeOf(o).h&&n.y+s.h>(o.y||0));if(!o)break;n.x=(o.x||0)+sizeOf(o).w+GAP}}
// Older boards kept versions in one place. Each series gets a row of its own, oldest first. Returns the newest ones.
function unstack(){const out=[];for(const p of doc.pages){const by={};for(const n of p.nodes)if(n.of)(by[n.of]||=[]).push(n);let y=Math.max(0,...p.nodes.filter(n=>!n.of||by[n.of].length<2).map(n=>(n.y||0)+sizeOf(n).h))+120;
  for(const l of Object.values(by)){l.sort((a,b)=>a.v-b.v);if(l.length>1){let x=Math.min(0,...p.nodes.map(n=>n.x||0));for(const n of l){n.x=x;n.y=y;x+=sizeOf(n).w+GAP}y+=Math.max(...l.map(n=>sizeOf(n).h))+120;out.push(l[l.length-1].id)}l.forEach(n=>{delete n.of;delete n.v})}}return out}

// A step back is a change, or only a pick, so one click too deep can be taken back as well.
let chosen=null,changed=false;const pickNow=()=>({page:page.id,sel:[...sel],row:selRow,rows:rowPicks.key===pickKey()?rowPicks.of:{},state}),pickSame=(a,b)=>a.page===b.page&&JSON.stringify([a.sel,a.sel.length?[a.row,a.rows]:0])===JSON.stringify([b.sel,b.sel.length?[b.row,b.rows]:0]);
const trim=()=>{let n=past.filter(s=>s.doc).length;while(n>120||past.length>400)if(past.shift().doc)n--};
// Once a pick is final, the one before it becomes a step. Turning a page is none, and a change brings its own.
function settlePick(){if(!page)return;const was=chosen,now=pickNow();chosen=now;if(changed||!was||was.page!==now.page){changed=false;return}if(pickSame(was,now))return;past.push({at:was});while(next.length&&!next[next.length-1].doc)next.pop();trim();controls()}
const snap0=()=>({doc:JSON.stringify({doc,page:page.id}),at:pickNow()}),keep=()=>{changed=false;settlePick();watch();past.push(snap0());trim();next=[];changed=true};
function load(j){watched=[];const d=JSON.parse(j);doc=d.doc;page=doc.pages.find(p=>p.id===d.page)||doc.pages[0];index()}
function swap(a,b){changed=false;settlePick();let s;
 // A pick that would show nothing new is passed over.
 do{s=a.pop();if(!s)return panels();b.push(s.doc?snap0():{at:pickNow()});if(s.doc)load(s.doc);else if(s.at.page!==page.id)goPage(s.at.page);sel=s.at.sel.filter(node);selRow=s.at.row;rowPicks={key:pickKey(),of:s.at.rows};state=s.at.state}while(!s.doc&&pickSame(pickNow(),chosen));
 chosen=pickNow();if(s.doc){refresh();save()}else{marks();panels()}}
const undo=()=>swap(past,next),redo=()=>swap(next,past);
const change=f=>{keep();f();index();mirror();sel=sel.filter(node);refresh();save()};
const pack=()=>JSON.stringify({v:2,pages:doc.pages,page:page.id,seen,comments,base,heard});
let saving;async function put(){const r=await fetch('board',{method:'PUT',headers:{'X-Canvas':'1'},body:pack()});if(!r.ok)throw 0}
const save=()=>{if(!ready)return;clearTimeout(saving);saving=setTimeout(async()=>{try{await put()}catch{say('Not saved. Check the connection, or reload.');saving=setTimeout(save,5000)}},500)};
const say=t=>{const s=$('#say');s.textContent=t;s.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>s.classList.remove('on'),2400)};

// New ids for a copy. What a single row changes is kept by id, so it moves along.
const renew=n=>{const m={},all=[];(function w(k){const o=k.id;k.id=uid();m[o]=k.id;delete k.of;delete k.v;all.push(k);(k.children||[]).forEach(w)})(n);for(const k of all)for(const r of k.rows||[])if(r._own)r._own=Object.fromEntries(Object.entries(r._own).map(([i,v])=>[m[i]||i,v]));return n};
function detach(i){const l=siblings(i),k=l.findIndex(n=>n.id===i);return l.splice(k,1)[0]}
// Where a node sits, in the units of its parent, from what is on screen.
function boxIn(i,up,row=selRow){const e=elOf(i,row),p=up&&elOf(up.id,row);if(!e)return{x:0,y:0,w:100,h:40};const a=e.getBoundingClientRect(),z=cam.z,b=p?p.getBoundingClientRect():{left:origin().x+cam.x,top:origin().y+cam.y};const r=v=>Math.round(v);return{x:r((a.left-b.left)/z),y:r((a.top-b.top)/z),w:r(a.width/z),h:r(a.height/z)}}
function put_(n,up,at){(up?up.children:page.nodes).splice(at??1e9,0,n)}
function free(n,b){delete n.r;delete n.pin;n.x=b.x;n.y=b.y;if(n.w==='fill')n.w=b.w;if(n.h==='fill')n.h=b.h}
function group(auto){const ids=topmost(sel);if(!ids.length)return;const up=upOf(ids[0]);if(ids.some(i=>upOf(i)!==up)||up?.type==='list')return say('Pick things that sit side by side in one frame');
 const bs=ids.map(i=>boxIn(i,up)),x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y)),w=Math.max(...bs.map(b=>b.x+b.w))-x,h=Math.max(...bs.map(b=>b.y+b.h))-y;
 change(()=>{const l=up?up.children:page.nodes,at=Math.min(...ids.map(i=>l.findIndex(n=>n.id===i))),g={id:uid(),type:'frame',name:auto?'Auto layout':'Group',x,y,w,h,layout:'none',children:[]};
  const items=ids.map((i,k)=>({n:detach(i),b:bs[k]}));l.splice(at,0,g);items.forEach(({n,b})=>{free(n,{...b,x:b.x-x,y:b.y-y});g.children.push(n)});if(auto)flowOf(g,items.map(({b})=>({...b,x:b.x-x,y:b.y-y})));if(auto)g.w=g.h='hug';sel=[g.id]})}
// Reads direction, order, gap and padding from how things lie now.
function flowOf(n,bs){const k=n.children.map((c,i)=>({c,b:bs[i]})).filter(o=>o.b);const over=(a,b,s,z)=>Math.min(a[s]+a[z],b[s]+b[z])-Math.max(a[s],b[s]);let row=0,col=0;for(let i=1;i<k.length;i++){if(over(k[i-1].b,k[i].b,'y','h')>0)row++;else col++}
 const dir=row>=col&&k.length>1?'row':'col',s=dir==='row'?'x':'y',z=dir==='row'?'w':'h';k.sort((a,b)=>a.b[s]-b.b[s]);n.children=k.map(o=>o.c).concat(n.children.filter(c=>!k.some(o=>o.c===c)));
 const gs=k.slice(1).map((o,i)=>o.b[s]-k[i].b[s]-k[i].b[z]).sort((a,b)=>a-b),W=typeof n.w==='number'?n.w:0,H=typeof n.h==='number'?n.h:0;n.layout=dir;n.gap=Math.max(0,Math.round(gs[gs.length>>1]||0));
 const L=Math.min(...k.map(o=>o.b.x)),T=Math.min(...k.map(o=>o.b.y)),R=Math.max(...k.map(o=>o.b.x+o.b.w)),B=Math.max(...k.map(o=>o.b.y+o.b.h));n.pad=[T,Math.max(0,W-R),Math.max(0,H-B),L].map(v=>Math.max(0,Math.round(v)));
 const c=dir==='row'?'y':'x',q=dir==='row'?'h':'w',mid=k.every(o=>Math.abs(o.b[c]+o.b[q]/2-k[0].b[c]-k[0].b[q]/2)<2),st=k.every(o=>Math.abs(o.b[c]-k[0].b[c])<2);n.align=st?'start':mid?'center':'start';n.children.forEach(o=>{delete o.x;delete o.y;delete o.r;delete o.pin});if(!W)n.w='hug';if(!H)n.h='hug'}
function setLayout(n,dir){if(n.type==='list')return;if(dir==='none'){const bs=n.children.map(c=>boxIn(c.id,n)),b=boxIn(n.id,upOf(n.id));n.layout='none';n.children.forEach((c,i)=>free(c,bs[i]));if(typeof n.w!=='number'&&n.w!=='fill')n.w=b.w;if(typeof n.h!=='number')n.h=b.h}
 else if(!flows(n)){flowOf(n,n.children.map(c=>boxIn(c.id,n)));n.layout=dir}else n.layout=dir}
function ungroup(){const l=topmost(sel).filter(i=>node(i).type==='frame'&&node(i).children.length);if(!l.length)return;const m=l.map(i=>{const n=node(i),up=upOf(i);return{n,up,bs:n.children.map(c=>boxIn(c.id,up))}});change(()=>{const out=[];for(const{n,up,bs}of m){const k=(up?up.children:page.nodes),at=k.indexOf(n);n.children.forEach((c,i)=>{if(!flows(up))free(c,bs[i]);out.push(c.id)});k.splice(at,1,...n.children)}sel=out})}
// A copy lands where you would put it: again by the same step, else beside the original with the gap its neighbours have, and never on top of something.
let last=null;
function duplicate(){let ids=topmost(sel);if(!ids.length)return say('Pick something to duplicate');const up=upOf(ids[0]);
 if(up?.type==='list'){const at=Math.min(selRow,up.rows.length-1);change(()=>{up.rows.splice(at+1,0,copyOf(up.rows[at]));selRow=at+1});return}
 if(ids.some(i=>upOf(i)!==up))ids=ids.filter(i=>upOf(i)===up);
 const bs=ids.map(i=>boxIn(i,up)),step=flows(up)?null:nextStep(ids,up,bs);
 change(()=>{const l=up?up.children:page.nodes,out=[];let at=Math.max(...ids.map(i=>l.findIndex(n=>n.id===i)));for(const i of ids){const n=renew(copyOf(node(i)));if(step&&!n.abs||step){const p=n.pin||'l';n.y=(n.y||0)+step.y;if(p!=='r')n.x=(n.x||0)+step.x;if(p!=='l')n.r=(n.r||0)-step.x}l.splice(++at,0,n);out.push(n.id)}last=step?{ids:out,from:bs}:null;sel=out});reveal()}
function nextStep(ids,up,bs){const X=Math.min(...bs.map(b=>b.x)),Y=Math.min(...bs.map(b=>b.y)),W=Math.max(...bs.map(b=>b.x+b.w))-X,H=Math.max(...bs.map(b=>b.y+b.h))-Y;
 if(last&&last.ids.length===ids.length&&ids.every(i=>last.ids.includes(i))){const k=last.ids.indexOf(ids[0]),dx=bs[0].x-last.from[k].x,dy=bs[0].y-last.from[k].y;const f=up?boxIn(up.id,null):null,fits=!f||X<0||Y<0||X+W>f.w||Y+H>f.h||X+dx>=0&&Y+dy>=0&&X+dx+W<=f.w&&Y+dy+H<=f.h;if((dx||dy)&&fits)return{x:dx,y:dy}}
 const other=(up?up.children:page.nodes).filter(n=>!ids.includes(n.id)&&elOf(n.id,selRow)).map(n=>boxIn(n.id,up)),room=up?boxIn(up.id,null):null,hit=(x,y,g)=>other.some(o=>x<o.x+o.w+g&&x+W+g>o.x&&y<o.y+o.h+g&&y+H+g>o.y);
 // Neighbours on the same line say how things are laid out, and how far apart.
 const side=other.filter(o=>Math.min(o.y+o.h,Y+H)-Math.max(o.y,Y)>Math.min(o.h,H)*.5),pile=other.filter(o=>Math.min(o.x+o.w,X+W)-Math.max(o.x,X)>Math.min(o.w,W)*.5),gx=side.map(o=>o.x>=X+W?o.x-X-W:X-o.x-o.w).filter(g=>g>=0).sort((a,b)=>a-b)[0],gy=pile.map(o=>o.y>=Y+H?o.y-Y-H:Y-o.y-o.h).filter(g=>g>=0).sort((a,b)=>a-b)[0];
 const base=up?16:56,GX=gx!==undefined&&gx<=(up?120:240)?gx:base,GY=gy!==undefined&&gy<=(up?120:240)?gy:up?base:72,down=gy!==undefined&&(gx===undefined||gy<gx)||!!up&&gx===undefined&&W>room.w*.5,clear=up?0:20;
 for(const way of down?['y','x']:['x','y']){let x=way==='x'?W+GX:0,y=way==='y'?H+GY:0;for(let k=0;k<60;k++){if(!hit(X+x,Y+y,Math.min(clear,way==='x'?GX:GY)-.5)){if(up&&(X+x+W>room.w||Y+y+H>room.h))break;return{x:Math.round(x),y:Math.round(y)}}if(way==='x')x+=W+GX;else y+=H+GY}}
 return{x:10,y:10}}
function remove(){const ids=topmost(sel).filter(i=>upOf(i)?.type!=='list');if(!ids.length)return say(sel.length?'A list needs its row':'');change(()=>{ids.forEach(detach);sel=[]})}
let clip=[];const copy=()=>{clip=topmost(sel).map(i=>({n:copyOf(node(i)),b:boxIn(i,null)}));if(clip.length)say('Copied')};
function paste(){if(!clip.length)return;const t=node(sel[0]),up=holds(t)&&t.type!=='list'?t:t?upOf(t.id):null,into=up&&up.type!=='list'?up:null;change(()=>{sel=clip.map(({n,b})=>{const c=renew(copyOf(n));if(!flows(into)&&!into){c.x=b.x+30;c.y=b.y+30;delete c.pin;delete c.r}put_(c,into);return c.id})})}
function order(d){change(()=>{for(const i of d>0?[...sel].reverse():sel){const l=siblings(i),k=l.findIndex(n=>n.id===i),t=Math.max(0,Math.min(l.length-1,k+d));l.splice(t,0,l.splice(k,1)[0])}})}
