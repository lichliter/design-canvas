// Pointer and keys: pick, move, resize, reorder, draw. Works like the design tools people know.
let tool='move',drag=null,space=false,tap={t:0},measure=false;const points=new Map();let pinch=null;
const world_=(x,y)=>({x:(x-origin().x-cam.x)/cam.z,y:(y-origin().y-cam.y)/cam.z});
function pathAt(e){const l=[];let d=e.target.closest?.('[data-id]'),row=0;const f=d;while(d&&world.contains(d)){l.unshift(d.dataset.id);d=d.parentElement.closest('[data-id]')}if(f)row=rowOf(f);return{ids:l,row}}
const rowOf=e=>{const r=e.closest('[data-row]');return r?+r.dataset.row:0};
// A click takes the thing inside the frame. Lists and their row are see-through. ⌘ goes all the way down, a double click one step.
function choose(P,deep){const p=P.ids;if(!p.length)return null;if(deep)return p[p.length-1];const up=sel[0]&&upOf(sel[0]);if(up&&up.type!=='list'){const s=p.find(i=>upOf(i)===up);if(s&&s!==p[0])return s}
 let k=0;while(k<p.length-1&&(k===0||node(p[k]).type==='list'||upOf(p[k])?.type==='list'||(node(p[k]).type==='frame'&&node(p[k]).through)))k++;return node(p[k]).lock?p[0]:p[k]}
// Shift adds the piece that matches what is picked: a neighbour, else one of the same kind or just as deep. Never something that holds what is picked.
function chooseMore(P){const p=P.ids,a=node(sel[0]);if(!a||!p.length)return choose(P);if(p.slice(1).some(i=>node(i).lock))return null;if(!upOf(a.id))return p[0];
 const bad=i=>sel.some(s=>inside(s,i)),up=upOf(a.id),near=p.find(i=>upOf(i)===up);if(near&&!bad(near))return near;
 const last=p[p.length-1],i=!holds(a)&&!holds(node(last))?last:p[Math.min(chain(a.id).length,p.length)-1];return bad(i)?p.slice(1).reverse().find(j=>!bad(j))||null:i}
function pickMore(i,row){const of=Object.fromEntries(sel.map(j=>[j,rowsOf(j)])),had=of[i]||[],now=!listOf(i)?had.length?[]:[row]:had.includes(row)?had.filter(r=>r!==row):[...had,row];
 if(now.length){if(!had.length)sel=[...sel,i];of[i]=now}else{sel=sel.filter(j=>j!==i);delete of[i]}
 selRow=now.length?now[now.length-1]:of[sel[0]]?.[0]||0;rowPicks={key:pickKey(),of};
 // Two of the same thing mean just these two, not all of them.
 if(sel.some(j=>of[j].length>1||alike(j).some(k=>sel.includes(k))))state='_own';marks();panels()}
const stepIn=(p,k)=>{let j=k+1;while(j<p.length-1&&(node(p[j]).type==='list'||upOf(p[j])?.type==='list'))j++;return p[j]};
// Shift and a double click go one step deeper into what is under the pointer. Everything else stays picked.
let more={t:0};
function shiftPick(i,P){const now=Date.now(),p=P.ids,k=p.indexOf(more.i);
 if(now-more.t<420&&k>=0&&more.row===P.row){const b=more.before;sel=b.sel;selRow=b.selRow;rowPicks=b.rowPicks;state=b.state;const on=p.filter(j=>sel.includes(j)&&rowsOf(j).includes(P.row)).pop(),at=on?p.indexOf(on):k,to=at<p.length-1?stepIn(p,at):p[at];more={t:0};if(on&&to!==on)pickMore(on,P.row);if(to!==on)pickMore(to,P.row);else{marks();panels()}return}
 more={t:now,i,row:P.row,before:{sel:[...sel],selRow,rowPicks,state}};pickMore(i,P.row)}
const pickOnly=(i,row)=>{sel=i?[i]:[];selRow=row||0;state='';marks();panels()};
view.addEventListener('pointerdown',e=>{if(e.target.isContentEditable||e.target.closest('button'))return;if(playing)play(null);document.activeElement?.blur?.();points.set(e.pointerId,[e.clientX,e.clientY]);try{view.setPointerCapture(e.pointerId)}catch{}
 if(points.size===2){if(drag?.on&&(drag.k==='move'||drag.k==='size'))undo();drag=null;band=drop=null;const[a,b]=[...points.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:cam.z,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};return}
 const s={px:e.clientX,py:e.clientY,on:false,touch:e.pointerType==='touch'},pan=()=>{drag={...s,k:'pan',cam:{...cam}};view.classList.add('pan')};
 if(space||tool==='hand'||e.button===1||e.button===2)return pan();
 const pin=e.target.closest('.pin'),h=e.target.closest('.h'),nm=e.target.closest('.name');
 if(note&&!closeNote())return;if(pin){drag={...s,k:'pin',m:comments[+pin.dataset.i]};return}
 if(h){const i=sel[0],n=node(i);drag={...s,k:'size',h:h.dataset.h,i,b:boxIn(i,upOf(i)),was:copyOf({x:n.x,y:n.y,r:n.r,w:n.w,h:n.h}),lines:snapLines([i])};return}
 if(tool==='frame'||tool==='text'){const P=pathAt(e),up=P.ids.map(node).filter(n=>n.type==='frame'&&!flows(n)&&!listOf(n.id)).pop()||null;drag={...s,k:'draw',t:tool,up,row:P.row};return}
 const P=nm?{ids:[nm.dataset.name],row:0}:pathAt(e),deep=e.metaKey||e.ctrlKey,again=e.shiftKey&&!deep&&Date.now()-more.t<420&&P.ids.includes(more.i),i=nm?nm.dataset.name:again?more.i:e.shiftKey&&!deep?chooseMore(P):choose(P,deep||tool==='comment');
 if(tool==='comment'){drag={...s,k:'note',i,row:P.row};return}
 if(!i||(s.touch&&!sel.includes(i))){if(s.touch){pan();drag.tap=i;drag.row=P.row;return}drag={...s,k:'band',add:e.shiftKey?[...sel]:[],up:e.shiftKey&&P.ids.length&&sel[0]?upOf(sel[0]):null};if(!e.shiftKey)pickOnly(null);return}
 if(e.shiftKey)return deep?pickMore(i,P.row):shiftPick(i,P);
 const root=!nm&&P.ids.length===1&&!upOf(i)&&holds(node(i))&&!sel.includes(i);
 if(!sel.includes(i))pickOnly(i,P.row);else if(P.ids.includes(i))selRow=P.row;
 drag=root?{...s,k:'band',add:[],up:node(i),keep:i}:{...s,k:'move',hit:i,P}});
view.addEventListener('pointermove',e=>{if(points.has(e.pointerId))points.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&points.size===2){const[a,b]=[...points.values()],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,o=origin();cam.x+=x-pinch.x;cam.y+=y-pinch.y;pinch.x=x;pinch.y=y;return zoomTo(pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d,x-o.x,y-o.y)}
 if(!drag){if(e.pointerType==='touch'||tool==='hand')return;under=e.target.closest?.('#world [data-id]')||view;if(e.altKey&&sel.length)return measureNow(e.metaKey||e.ctrlKey);const P=pathAt(e),nm=e.target.closest('.name'),deep=e.metaKey||e.ctrlKey||tool==='comment',i=nm?nm.dataset.name:e.shiftKey&&!deep?chooseMore(P):choose(P,deep);if(hot?.id!==i||hot?.row!==P.row||measure){hot=i?{id:i,row:P.row}:null;measure=false;guides=[];marks();treeHot()}return}
 const dx=e.clientX-drag.px,dy=e.clientY-drag.py;if(!drag.on&&Math.hypot(dx,dy)<4)return;
 if(drag.k==='pan'){drag.on=true;cam.x=drag.cam.x+dx;cam.y=drag.cam.y+dy;return place()}
 const o=origin();
 if(drag.k==='pin')return;
 if(drag.k==='band'||drag.k==='draw'||drag.k==='note'){drag.on=true;band={x:Math.min(drag.px,e.clientX)-o.x,y:Math.min(drag.py,e.clientY)-o.y,w:Math.abs(dx),h:Math.abs(dy)};
  if(drag.k==='band'){const l=(drag.up?drag.up.type==='list'?[]:drag.up.children:page.nodes),hit=l.filter(n=>!n.lock).filter(n=>{const r=rect(n.id,0);return r&&r.x<band.x+band.w&&r.x+r.w>band.x&&r.y<band.y+band.h&&r.y+r.h>band.y}).map(n=>n.id);sel=[...new Set([...drag.add,...hit])];selRow=0}return marks()}
 if(!drag.on){drag.on=true;keep();if(drag.k==='move')startMove(e)}
 drag.k==='size'?resize(dx/cam.z,dy/cam.z,e):move(dx/cam.z,dy/cam.z,e)});
function startMove(e){let ids=topmost(sel).filter(i=>!node(i).lock&&upOf(i)?.type!=='list');if(e.altKey){ids=ids.map(i=>{const n=renew(copyOf(node(i))),l=siblings(i);l.splice(l.findIndex(k=>k.id===i)+1,0,n);return n.id});index();sel=ids;draw()}
 drag.ids=ids;drag.was=ids.map(i=>{const n=node(i);return{i,x:n.x,y:n.y,r:n.r,flow:flows(upOf(i))&&!n.abs,b:boxIn(i,null)}});drag.lines=snapLines(ids);const l=drag.was.map(w=>w.b);drag.b=l.length?{x:Math.min(...l.map(b=>b.x)),y:Math.min(...l.map(b=>b.y)),x2:Math.max(...l.map(b=>b.x+b.w)),y2:Math.max(...l.map(b=>b.y+b.h))}:null}
// Edges and middles of the frame and the neighbours.
function snapLines(ids){const up=upOf(ids[0]),l=(up?up.type==='list'?[]:up.children:page.nodes).filter(n=>!ids.includes(n.id)).map(n=>n.id),bs=l.filter(i=>elOf(i,selRow)).map(i=>boxIn(i,null)).slice(0,80);if(up)bs.push({...boxIn(up.id,null),up:true});return bs}
function stick(b,lines,ex=['l','c','r'],ey=['t','m','b']){const T=6/cam.z;let sx=null,sy=null;const X={l:b.x,c:(b.x+b.x2)/2,r:b.x2},Y={t:b.y,m:(b.y+b.y2)/2,b:b.y2};
 for(const o of lines){for(const [v,mid] of [[o.x],[o.x+o.w/2,1],[o.x+o.w]])for(const k of ex){if((k==='c')!==!!mid)continue;const d=v-X[k];if(Math.abs(d)<T&&(!sx||Math.abs(d)<Math.abs(sx.d)))sx={d,v,o}}for(const [v,mid] of [[o.y],[o.y+o.h/2,1],[o.y+o.h]])for(const k of ey){if((k==='m')!==!!mid)continue;const d=v-Y[k];if(Math.abs(d)<T&&(!sy||Math.abs(d)<Math.abs(sy.d)))sy={d,v,o}}}return{sx,sy}}
const S=b=>({x:b.x*cam.z+cam.x,y:b.y*cam.z+cam.y,w:b.w*cam.z,h:b.h*cam.z});
function showGuides(b,lines,sx,sy){guides=[];const q={...b,w:b.x2-b.x,h:b.y2-b.y};
 if(sx){const near=lines.filter(o=>[o.x,o.x+o.w/2,o.x+o.w].some(v=>Math.abs(v-sx.v)<.6)),a=Math.min(b.y,...near.map(o=>o.y)),z=Math.max(b.y2,...near.map(o=>o.y+o.h));guides.push(S({x:sx.v,y:a,w:0,h:z-a}))}
 if(sy){const near=lines.filter(o=>[o.y,o.y+o.h/2,o.y+o.h].some(v=>Math.abs(v-sy.v)<.6)),a=Math.min(b.x,...near.map(o=>o.x)),z=Math.max(b.x2,...near.map(o=>o.x+o.w));guides.push(S({x:a,y:sy.v,w:z-a,h:0}))}
 guides.push(...gapsOf(q,lines))}
// The distance to the nearest thing on each side, or to the frame's edge.
function gapsOf(q,lines){const out=[],up=lines.find(o=>o.up),l=lines.filter(o=>!o.up),mx=q.x+q.w/2,my=q.y+q.h/2,row=l.filter(o=>o.y<q.y+q.h&&o.y+o.h>q.y),col=l.filter(o=>o.x<q.x+q.w&&o.x+o.w>q.x),max=(a,f)=>a.reduce((m,o)=>f(o)>f(m)?o:m,a[0]);
 const L=max(row.filter(o=>o.x+o.w<=q.x+.5),o=>o.x+o.w),R=max(row.filter(o=>o.x>=q.x+q.w-.5),o=>-o.x),T=max(col.filter(o=>o.y+o.h<=q.y+.5),o=>o.y+o.h),B=max(col.filter(o=>o.y>=q.y+q.h-.5),o=>-o.y);
 const h=(a,b)=>{const n=Math.round(b-a);if(n>0&&n<600)out.push({...S({x:a,y:my,w:b-a,h:0}),t:'gap',d:'x',n})},v=(a,b)=>{const n=Math.round(b-a);if(n>0&&n<600)out.push({...S({x:mx,y:a,w:0,h:b-a}),t:'gap',d:'y',n})};
 if(L)h(L.x+L.w,q.x);else if(up)h(up.x,q.x);if(R)h(q.x+q.w,R.x);else if(up)h(q.x+q.w,up.x+up.w);if(T)v(T.y+T.h,q.y);else if(up)v(up.y,q.y);if(B)v(q.y+q.h,B.y);else if(up)v(q.y+q.h,up.y+up.h);return out}
// Alt measures through frames. Over something else: the distance to the biggest piece there that doesn't hold what is picked, or to what is inside it when the two touch. With ⌘ to the smallest piece. Over what is picked: to the nearest things on every side.
let under=null;
const boxOf=e=>{const a=e.getBoundingClientRect(),o=origin(),r=Math.round;return{x:r((a.left-o.x-cam.x)/cam.z),y:r((a.top-o.y-cam.y)/cam.z),w:r(a.width/cam.z),h:r(a.height/cam.z)}},holder=e=>{const p=e.parentElement?.closest('[data-id]');return p&&world.contains(p)?p:null},piecesIn=e=>[...e.querySelectorAll('[data-id]')].filter(c=>holder(c)===e);
const seeThrough=e=>holds(node(e.dataset.id))&&!e.style.background&&!e.style.boxShadow;
function between(deep){const E=elOf(sel[0],selRow);if(!E||!under||!world.contains(under)&&under!==view)return{g:[]};const q=boxOf(E),T=under===view?null:under;
 if(!T||T===E||E.contains(T)){const l=[],add=c=>{const b=boxOf(c),clear=seeThrough(c),kids=piecesIn(c);if(!b.w||!b.h||clear&&!kids.length)return;const ox=b.x<q.x+q.w&&b.x+b.w>q.x,oy=b.y<q.y+q.h&&b.y+b.h>q.y,near=ox&&(Math.abs(b.y+b.h-q.y)<1||Math.abs(b.y-q.y-q.h)<1)||oy&&(Math.abs(b.x+b.w-q.x)<1||Math.abs(b.x-q.x-q.w)<1);if(clear&&(near||ox&&oy))kids.forEach(add);else if(!(ox&&oy))l.push(b)};
  let a=E,p;while(p=holder(a)){piecesIn(p).forEach(c=>c!==a&&add(c));a=p}return{g:gapsOf(q,a===E?l:[...l,{...boxOf(a),up:true}])}}
 const path=[];for(let e=T;e;e=holder(e))path.unshift(e);const k=path.findIndex(e=>!e.contains(E));if(k<0)return{g:gapsOf(q,[{...boxOf(T),up:true}]),e:T};
 for(const e of deep?[T]:path.slice(k)){const g=gapsOf(q,[boxOf(e)]);if(g.length||e===T)return{g,e}}}
function measureNow(deep){measure=true;const m=between(deep);guides=m.g;hot=m.e?{id:m.e.dataset.id,row:rowOf(m.e)}:null;marks();treeHot()}
function move(dx,dy,e){if(!drag.b)return;if(e.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0}dx=Math.round(dx);dy=Math.round(dy);const flow=drag.was.every(w=>w.flow);guides=[];drop=null;
 const at=containerAt(e,drag.ids),home=upOf(drag.ids[0]),top=!home;drag.to=null;
 // Loose frames stay loose. Use the tree to put one inside another.
 const may=at&&!(top&&drag.ids.some(i=>holds(node(i))));
 if(flow||(may&&at.n!==home&&(flows(at.n)||!e.metaKey))){if(flow||at.n!==home){for(const w of drag.was)world.querySelectorAll(`[data-id="${w.i}"]`).forEach(x=>{x.style.transform=`translate(${dx}px,${dy}px)`;x.style.opacity=.6;x.style.zIndex=9});const t=may?at:flow?null:null;if(t)aim(t,e);else if(flow){drag.to={up:null};}return marks()}}
 if(!e.metaKey&&!e.ctrlKey){const b={x:drag.b.x+dx,x2:drag.b.x2+dx,y:drag.b.y+dy,y2:drag.b.y2+dy},s=stick(b,drag.lines);if(s.sx)dx=Math.round(dx+s.sx.d);if(s.sy)dy=Math.round(dy+s.sy.d);showGuides({x:drag.b.x+dx,x2:drag.b.x2+dx,y:drag.b.y+dy,y2:drag.b.y2+dy},drag.lines,s.sx,s.sy)}
 for(const w of drag.was){const n=node(w.i),p=n.pin||'l';if(w.flow)continue;n.y=(w.y||0)+dy;if(p!=='r')n.x=(w.x||0)+dx;if(p!=='l')n.r=(w.r||0)-dx}
 new Set(drag.was.map(w=>rootOf(w.i).id)).forEach(redraw);live()}
function containerAt(e,not){const l=document.elementsFromPoint(e.clientX,e.clientY);for(const x of l){const d=x.closest?.('[data-id]');if(!d||!world.contains(d))continue;let q=d;while(q&&world.contains(q)){const i=q.dataset.id,n=node(i);if(n&&n.type==='frame'&&!not.includes(i)&&!not.some(j=>inside(i,j)))return{n,row:rowOf(q)};q=q.parentElement.closest('[data-id]')}}return null}
function aim(t,e){const o=origin(),r=rect(t.n.id,t.row);if(!r)return;if(!flows(t.n)){drag.to={up:t.n,row:t.row,at:1e9};drop={...r,h:r.h};return}
 const row=t.n.layout==='row',ks=t.n.children.filter(c=>!drag.ids.includes(c.id)&&!c.abs).map(c=>({c,r:rect(c.id,t.row)})).filter(k=>k.r),p=row?e.clientX-o.x:e.clientY-o.y;let i=ks.findIndex(k=>p<(row?k.r.x+k.r.w/2:k.r.y+k.r.h/2));if(i<0)i=ks.length;
 const a=ks[i-1]?.r,b=ks[i]?.r,mid=row?(a&&b?(a.x+a.w+b.x)/2:b?b.x-3:a?a.x+a.w+3:r.x+4):(a&&b?(a.y+a.h+b.y)/2:b?b.y-3:a?a.y+a.h+3:r.y+4);drop=row?{x:mid-1.5,y:r.y+3,w:3,h:r.h-6}:{x:r.x+3,y:mid-1.5,w:r.w-6,h:3};drag.to={up:t.n,row:t.row,before:ks[i]?.c.id}}
function resize(dx,dy,e){const n=node(drag.i),b=drag.b,h=drag.h,up=upOf(n.id),flow=flows(up)&&!n.abs,w=drag.was;let x1=b.x,y1=b.y,x2=b.x+b.w,y2=b.y+b.h;if(h.includes('e'))x2+=dx;if(h.includes('w'))x1+=dx;if(h.includes('s'))y2+=dy;if(h.includes('n'))y1+=dy;
 guides=[];if(!flow&&!e.metaKey&&!e.ctrlKey){const p=up?boxIn(up.id,null):{x:0,y:0},g={x:x1+p.x,x2:x2+p.x,y:y1+p.y,y2:y2+p.y},s=stick(g,drag.lines,h.includes('e')?['r']:h.includes('w')?['l']:[],h.includes('s')?['b']:h.includes('n')?['t']:[]);if(s.sx){if(h.includes('e'))x2+=s.sx.d;else x1+=s.sx.d}if(s.sy){if(h.includes('s'))y2+=s.sy.d;else y1+=s.sy.d}showGuides({x:x1+p.x,x2:x2+p.x,y:y1+p.y,y2:y2+p.y},drag.lines,s.sx,s.sy);guides=guides.filter(g=>g.t!=='gap')}
 let W=Math.max(1,Math.round(x2-x1)),H=Math.max(1,Math.round(y2-y1));if((e.shiftKey||n.type==='image')&&h.length===2){H=Math.round(W*b.h/b.w)}
 if(n.type==='icon'){n.size=Math.max(6,h.length===2||h==='e'||h==='w'?W:H)}else{if(/[ew]/.test(h)){if(n.pin==='lr'){if(h.includes('e'))n.r=(w.r||0)-Math.round(x2-b.x-b.w);else n.x=(w.x||0)+Math.round(x1-b.x)}else{n.w=W;if(n.pin==='r'){if(h.includes('e'))n.r=(w.r||0)-(W-b.w)}else if(h.includes('w')&&!flow)n.x=(w.x||0)+b.w-W}}if(/[ns]/.test(h)||(n.type==='image'&&h.length===2)){n.h=H;if(h.includes('n')&&!flow)n.y=(w.y||0)+b.h-H}}
 redraw(n.id);live()}
const up_=e=>{points.delete(e.pointerId);if(points.size<2)pinch=null;view.classList.remove('pan');const d=drag;drag=null;band=null;const to=d?.to;drop=null;guides=[];if(!d)return;
 if(d.k==='pan'){if(!d.on&&d.tap!==undefined)pickOnly(d.tap,d.row);return marks()}
 if(d.k==='band'){marks();panels();return}
 if(d.k==='draw')return drawn(d,e);
 // The box opens on release: a press would take the focus away from it again.
 if(d.k==='pin')return openNote(d.m);
 if(d.k==='note'){setTool('move');if(e.type==='pointercancel')return marks();return openNote(d.on||!d.i?areaNote(world_(d.px,d.py),world_(e.clientX,e.clientY)):{id:d.i,row:d.row,page:page.id,text:''})}
 if(d.on){if(d.k==='move'&&to){const o=d.was.map(w=>({w,n:node(w.i)})),z=cam.z,dx=(e.clientX-d.px)/z,dy=(e.clientY-d.py)/z,p=to.up?boxIn(to.up.id,null,to.row):null;for(const{w}of o)detach(w.i);let at=to.up?to.before?to.up.children.findIndex(c=>c.id===to.before):to.up.children.length:page.nodes.length;for(const{w,n}of o){const b={...w.b,x:Math.round(w.b.x+dx-(p?.x||0)),y:Math.round(w.b.y+dy-(p?.y||0))};if(!flows(to.up))free(n,b);else{delete n.x;delete n.y;delete n.r;delete n.pin}put_(n,to.up,at++)}if(to.row!==undefined)selRow=to.row}
  index();refresh();save();return}
 const now=Date.now(),same=sel.length===1&&tap.i===sel[0]&&now-tap.t<420;tap={i:sel[0],t:now};if(same&&d.k==='move'){const p=d.P.ids,k=p.indexOf(sel[0]),n=node(sel[0]);tap.t=0;if(n.type==='text')return write(n.id);if(n.type==='live')return play(n.id);if(k>=0&&k<p.length-1){let j=k+1;while(j<p.length-1&&(node(p[j]).type==='list'||upOf(p[j])?.type==='list'))j++;pickOnly(p[j],d.P.row);if(node(p[j]).type==='text'&&j===p.length-1)tap={i:p[j],t:Date.now()}}}
 else marks()};
view.addEventListener('pointerup',e=>{up_(e);settlePick()});view.addEventListener('pointercancel',e=>{if(drag?.on&&(drag.k==='move'||drag.k==='size')){drag=null;undo()}up_(e)});view.addEventListener('contextmenu',e=>e.preventDefault());view.addEventListener('pointerleave',()=>{if(hot&&!drag){hot=null;guides=[];marks();treeHot()}});
function drawn(d,e){const a=world_(d.px,d.py),b=world_(e.clientX,e.clientY),p=d.up?boxIn(d.up.id,null,d.row):{x:0,y:0},small=!d.on,x=Math.round(Math.min(a.x,b.x)-p.x),y=Math.round(Math.min(a.y,b.y)-p.y),w=Math.round(Math.abs(a.x-b.x)),h=Math.round(Math.abs(a.y-b.y)),n=d.t==='text'?{id:uid(),type:'text',name:'',x,y,w:small?'hug':w,h:'hug',text:'Text',size:16,weight:400,color:'ink'}:{id:uid(),type:'frame',name:'Frame',x,y,w:small?200:w,h:small?120:h,layout:'none',fill:'paper',radius:0,children:[]};setTool('move');change(()=>{put_(n,d.up);sel=[n.id];selRow=d.row||0});if(d.t==='text')write(n.id)}
function write(i){const n=node(i),e=elOf(i,selRow);if(!e||n.type!=='text')return;const l=listOf(i),before=e.textContent;over.textContent='';Object.assign(e.style,{overflow:'visible',cursor:'text',outline:'2px solid var(--pick)'});e.contentEditable='plaintext-only';if(!e.isContentEditable)e.contentEditable=true;e.focus();getSelection().selectAllChildren(e);
 e.onkeydown=k=>{k.stopPropagation();if(k.key==='Escape'||k.key==='Enter'&&!k.shiftKey&&n.lines===1||k.key==='Enter'&&(k.metaKey||k.ctrlKey)){k.preventDefault();e.blur()}};e.onblur=()=>{e.onblur=null;const t=e.innerText.replace(/\n$/,'');if(t===before)return refresh();change(()=>{if(n.bind&&l)l.rows[selRow][n.bind]=t;else n.text=t;if(!t&&!n.bind){detach(i);sel=[]}})}}
view.addEventListener('wheel',e=>{e.preventDefault();const o=origin();if(e.ctrlKey||e.metaKey)zoomTo(cam.z*Math.exp(-e.deltaY*(e.deltaMode?.05:.01)),e.clientX-o.x,e.clientY-o.y);else{const f=e.deltaMode?16:1,s=e.shiftKey&&!e.deltaX;cam.x-=(s?e.deltaY:e.deltaX)*f;cam.y-=s?0:e.deltaY*f;place()}},{passive:false});
let g0;addEventListener('gesturestart',e=>{e.preventDefault();g0=cam.z},{passive:false});addEventListener('gesturechange',e=>{e.preventDefault();const o=origin();if(points.size<2)zoomTo(g0*e.scale,e.clientX-o.x,e.clientY-o.y)},{passive:false});
function setTool(t){tool=t;view.dataset.tool=t;controls()}
function nudge(x,y){const ids=topmost(sel).filter(i=>!node(i).lock);if(!ids.length)return;const f=ids.length===1&&flows(upOf(ids[0]))&&!node(ids[0]).abs;if(f){const up=upOf(ids[0]);if(up.type==='list')return;return order(up.layout==='row'?Math.sign(x):Math.sign(y))}change(()=>ids.forEach(i=>{const n=node(i),p=n.pin||'l';if(flows(upOf(i))&&!n.abs)return;n.y=(n.y||0)+y;if(p!=='r')n.x=(n.x||0)+x;if(p!=='l')n.r=(n.r||0)-x}))}
addEventListener('keydown',e=>{const t=e.target,c=e.metaKey||e.ctrlKey,k=e.key.toLowerCase(),stop=()=>e.preventDefault();if(t.isContentEditable||/^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)){if(c&&k==='\\'){stop();sides()}return}
 if(e.key===' '){space=true;view.classList.add('hand');return stop()}
 if(c&&k==='o'){stop();return outline()}
 if(c&&k==='.'){stop();return sides()}
 if(c){const f={z:()=>e.shiftKey?redo():undo(),d:duplicate,c:copy,x:()=>{copy();remove()},v:paste,g:()=>e.shiftKey?ungroup():group(false),a:()=>{const n=node(sel[0]),l=n?siblings(n.id):page.nodes;sel=l.map(x=>x.id);refresh()},']':()=>order(1),'[':()=>order(-1),'\\':sides,'0':()=>zoomTo(1),'=':()=>zoomTo(cam.z*1.25),'+':()=>zoomTo(cam.z*1.25),'-':()=>zoomTo(cam.z/1.25)}[k];if(f){stop();f()}return}
 const one=sel.length===1?node(sel[0]):null;
 if(e.shiftKey&&k==='o'){stop();return outline()}
 if(e.shiftKey&&k==='a'){stop();return one&&one.type==='frame'&&!flows(one)?change(()=>setLayout(one,flowGuess(one))):group(true)}
 if(e.shiftKey&&(e.code==='Digit1'||e.code==='Digit2')){stop();return fit(e.code==='Digit2'?sel:null)}
 if(e.key==='Escape'){stop();if(tool!=='move')return setTool('move');const u=one&&upOf(one.id);return pickOnly(u?.type==='list'?u.id:u?.id,selRow)}
 if(e.key==='Enter'&&one){stop();if(e.shiftKey)return pickOnly(upOf(one.id)?.id,selRow);if(one.type==='text')return write(one.id);if(one.type==='live')return play(one.id);if(one.children?.length){sel=one.children.map(x=>x.id);return refresh()}}
 if(e.key==='Tab'&&one){stop();const l=siblings(one.id);return pickOnly(l[(l.indexOf(one)+(e.shiftKey?l.length-1:1))%l.length].id,selRow)}
 if(e.key==='Backspace'||e.key==='Delete'){stop();return remove()}
 const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(m){stop();const q=e.shiftKey?8:1;return nudge(m[0]*q,m[1]*q)}
 const s={v:'move',h:'hand',f:'frame',t:'text',c:'comment'}[k];if(s&&!e.altKey)setTool(s)});
const flowGuess=n=>{const c=copyOf(n);c.children=[...n.children];const b=n.children.map(x=>boxIn(x.id,n));flowOf(c,b);return c.layout};
addEventListener('keydown',e=>{if((e.key==='Alt'||e.altKey&&e.key==='Meta')&&!drag&&sel.length&&under&&!document.activeElement?.isContentEditable)measureNow(e.metaKey||e.ctrlKey)});addEventListener('keyup',e=>{if(e.key===' '){space=false;view.classList.remove('hand')}if(e.key==='Alt'&&!drag){measure=false;guides=[];marks()}});addEventListener('blur',()=>{space=false;view.classList.remove('hand')});new ResizeObserver(()=>page&&marks()).observe(view);
// ⌘D also works while a field has the cursor, before the browser makes a bookmark of it.
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='d'){e.preventDefault();e.stopPropagation();document.activeElement?.blur?.();duplicate()}},true);
