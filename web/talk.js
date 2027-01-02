// Comments, Send, and hearing back.
const tidy=t=>String(t??'').replace(/\s+/g,' ').trim().slice(0,60);
function where(i,row){const x=IX.get(i);if(!x)return'Something that is gone';const l=chain(i).filter((n,k,a)=>!(k&&k<a.length-1&&(n.type==='list'||a[k-1]?.type==='list'))),lst=listOf(i),r=lst?.rows[row];
 return[x.page.name,...l.map((n,k)=>(n.name||tidy(n.text)||n.type))].join(' › ')+(r&&lst.rows.length>1?` (row ${row+1}, “${tidy(r.subject||r.title||Object.values(r).find(z=>typeof z==='string'))}”)`:'')}
// A comment is a thread: who wrote what, and whether it was sent, read and resolved.
const linesOf=m=>[m,...(m.more||[])],unsent=m=>linesOf(m).filter(l=>l.by!=='ai'&&!l.sent),unread=()=>comments.filter(m=>m.unread&&!m.done),keyed=m=>{m.key||=uid().slice(-4);m.t||=Date.now();return m};
// A reaction says enough when no words are needed. The AI's goes on the user's last words, the user's on the AI's.
const FACES=['👍','❤️','😂','👀','👎'],lastOf=(m,ai)=>linesOf(m).filter(l=>(l.by==='ai')===ai).pop(),face=(l,up)=>{if(l.re)el('i','re',up).textContent=l.re};
async function react(m,f){const l=lastOf(m,true);l.re=l.re===f?'':f;if(!l.re)delete l.re;delete m.unread;closeNote();save();refresh();const e=l.re||'';sending=sending.then(async()=>{if(!await post([{m,l,re:e}],[])){if(l.re===f)delete l.re;save();refresh();say('Not sent. Check the connection.')}return true})}
// When a message was written. Older boards only kept it for the last one in a thread.
const timeOf=(m,l)=>l.at||(l===linesOf(m).pop()?m.t:0);
const stamp=m=>{const l=linesOf(m).pop();l.at||=m.t};
function clock(t){const d=new Date(t),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),ago=Math.round((day(new Date())-day(d))/864e5),at=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 return ago<1?at:ago===1?'Yesterday '+at:ago<7?d.toLocaleDateString([],{weekday:'short'})+' '+at:d.toLocaleDateString([],{month:'short',day:'numeric',...(d.getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})})+', '+at}
// Who wrote it, where and when.
function byline(m,l,up,top){const r=el('div','by',up),t=timeOf(m,l);el('small','',r).textContent=(l.by==='ai'?'AI':'You')+(top?' · '+IX.get(m.id).page.name+' › '+top.name:'')+(l.by!=='ai'&&!l.sent?' · not sent':'');if(t){const c=el('time','',r);c.textContent=clock(t);c.dateTime=new Date(t).toISOString();c.title=new Date(t).toLocaleString([],{dateStyle:'full',timeStyle:'short'})}}
const drafts={};
function talk(){const i=sel[0],l=comments.filter(m=>m.id===i&&!m.done),s=sect('Comments',l.length?String(l.length):'');if(sel.length>1){el('p','',s).textContent='To comment on all of these, press C and drag over them.';return}
 l.forEach(m=>thread(m,s));
 const t=el('textarea','',s);t.id='say-it';t.rows=2;t.placeholder='Such as “too big”. Enter sends it.';t.ariaLabel='Comment';t.value=drafts[i]||'';t.oninput=()=>drafts[i]=t.value;const add=()=>{const v=t.value.trim();if(!v)return;delete drafts[i];comments.push(keyed({id:i,row:selRow,page:page.id,text:v,at:Date.now()}));save();refresh();sendComments()};t.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();add()}if(e.key==='Escape')t.blur()};const r=el('div','row end',s);r.append(button('Send comment',add,{cls:'dark'}))}
// One comment in a list: where it is, and the last thing said.
function thread(m,up){const l=linesOf(m),z=l[l.length-1],c=el('div','thread'+(m.unread?' new':'')+(m.done?' done':'')+(m.id?'':' still'),up),top=m.id&&node(m.id)&&rootOf(m.id);
 byline(m,z,c,top);el('div','',c).textContent=z.text;face(z,c);if(m.id)c.onclick=()=>goThread(m)}
// Everything said on every page, newest first and unread on top. It shows when nothing is picked.
function stream(){const at=m=>m.t||0,l=[...comments].sort((a,b)=>!!b.unread-!!a.unread||at(b)-at(a)),open=l.filter(m=>!m.done),old=l.filter(m=>m.done);if(!l.length)return;const h=el('header','',props);el('h3','',h).textContent='Comments';
 if(unread().length)h.append(button('Mark all as read',()=>{comments.forEach(m=>delete m.unread);save();refresh()}));open.forEach(m=>thread(m,props));if(!open.length)el('p','',props).textContent='Nothing open.';
 if(old.length){const s=sect('Resolved',String(old.length));old.slice(0,40).forEach(m=>thread(m,s))}}
function showStream(){closeNote();sel=[];state='';if(hiding.right)side('right');refresh();props.scrollTop=0}
function goThread(m){closeNote();const top=node(m.id)&&rootOf(m.id);if(!top)return;if(page.id!==IX.get(m.id).page.id)goPage(IX.get(m.id).page.id);
 const r=spotOf(m),W=view.clientWidth,H=view.clientHeight;if(r&&(r.x<40||r.y<40||r.x+Math.min(r.w,W/2)>W-40||r.y+Math.min(r.h,H/2)>H-90)){cam.x+=W/2-r.x-Math.min(r.w,W)/2;cam.y+=H/2-r.y-Math.min(r.h,H)/2;place()}openNote(m)}
// A comment written right where it belongs: on a piece, or on an area dragged with the comment tool.
let note=null;
function areaNote(a,b){const r={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)},cx=r.x+r.w/2,cy=r.y+r.h/2,far=o=>Math.hypot(Math.max(o.x-cx,0,cx-o.x-o.w),Math.max(o.y-cy,0,cy-o.y-o.h));
 const top=page.nodes.map(n=>({n,b:boxIn(n.id,null)})).sort((p,q)=>far(p.b)-far(q.b))[0];if(!top)return null;
 return{id:top.n.id,row:0,page:page.id,text:'',area:{x:Math.round(r.x-top.b.x),y:Math.round(r.y-top.b.y),w:Math.round(r.w),h:Math.round(r.h)}}}
const spotOf=m=>{const r=rect(m.id,m.row);return r&&m.area?{x:r.x+m.area.x*cam.z,y:r.y+m.area.y*cam.z,w:m.area.w*cam.z,h:m.area.h*cam.z}:r};
// What an area holds, so the words that are sent say more than numbers.
function within(m){const a=spotOf(m),out=[];if(!a)return out;for(const e of world.querySelectorAll('[data-id]')){if(e.querySelector('[data-id]'))continue;const n=node(e.dataset.id),r=rect(n.id,rowOf(e)),t=tidy(e.textContent),x=r.x+r.w/2,y=r.y+r.h/2;if(!r.w||!t&&n.type!=='icon'&&n.type!=='image'||x<a.x||x>a.x+a.w||y<a.y||y>a.y+a.h)continue;const top=rootOf(n.id),s=(top.id===m.id?'':top.name+': ')+(t?`“${t}”`:n.name);if(!out.includes(s))out.push(s)}return out}
const spot=m=>{const a=m.area;if(!a)return where(m.id,m.row);const l=a.w||a.h?within(m):[];return where(m.id,0)+(a.w||a.h?`, area x ${a.x} y ${a.y}, ${a.w} × ${a.h}`:`, spot x ${a.x} y ${a.y}`)+(l.length?`, with ${l.slice(0,12).join(', ')}${l.length>12?` and ${l.length-12} more`:''}`:'')};
function openNote(m){if(!m)return marks();const old=comments.includes(m),reply=old&&(m.by==='ai'||m.sent),d=el('div','note',view);if(reply){const l=el('div','talked',d);linesOf(m).forEach(x=>{const c=el('div','',l);byline(m,x,c);el('span','',c).textContent=x.text;face(x,c)});requestAnimationFrame(()=>l.scrollTop=1e6)}
 if(reply&&lastOf(m,true)){const f=el('div','faces',d),now=lastOf(m,true).re;for(const x of FACES){const b=button(x,()=>react(m,x),{on:now===x});b.ariaLabel='React with '+x;f.append(b)}}
 const t=el('textarea','',d),r=el('div','row',d);note={m,d,t,old,reply};t.rows=reply?2:3;t.placeholder=reply?'Reply':'What should change here?';t.ariaLabel=reply?'Reply':'Comment';t.value=reply?'':m.text;
 for(const k of ['pointerdown','pointermove','pointerup','wheel','dblclick'])d.addEventListener(k,e=>e.stopPropagation());
 d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();closeNote(true)}else if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target===t){e.preventDefault();closeNote()}});
 if(reply)r.append(button(m.done?'Open again':'Resolve',()=>{m.done=!m.done;if(!m.done)delete m.done;closeNote();save();refresh()}));else if(old)r.append(button('Delete',()=>{comments=comments.filter(c=>c!==m);closeNote(true);save();refresh()}));else r.append(button('Cancel',()=>closeNote(true)));r.append(button(reply?'Reply':'Send',()=>closeNote(),{cls:'dark'}));
 if(m.unread){delete m.unread;save()}if(m.area||old){marks();panels()}else pickOnly(m.id,m.row);t.focus({preventScroll:true})}
// Closing keeps what was written, unless it is thrown away on purpose.
function closeNote(drop){const n=note;if(!n)return true;note=null;n.d.remove();const v=n.t.value.trim();if(!drop&&v&&n.reply){stamp(n.m);(n.m.more||=[]).push({text:v,at:Date.now()});n.m.t=Date.now();delete n.m.done;save();refresh();sendComments()}else if(!drop&&v&&v!==n.m.text){n.m.text=v;n.m.at=Date.now();if(!n.old)comments.push(keyed(n.m));save();refresh();sendComments()}else marks();view.focus?.({preventScroll:true});return true}
function placeNote(){if(!note)return;const{m,d}=note,r=node(m.id)&&m.page===page.id&&spotOf(m);d.hidden=!r;d.style.display=r?'':'none';if(!r)return;if((m.area?!note.old||m.done:note.old)&&(r.w||r.h))box('area',r);
 const W=view.clientWidth,H=view.clientHeight,w=d.offsetWidth,h=d.offsetHeight,at=(v,max)=>Math.max(8,Math.min(v,max-8)),right=r.x+r.w+12,left=r.x-w-12,beside=right+w<W-8||left>8;
 d.style.left=(beside?right+w<W-8?right:left:at(r.x,W-w))+'px';d.style.top=(beside?at(r.y,H-h-70):r.y+r.h+12+h<H-78?r.y+r.h+12:at(r.y-h-12,H-h-70))+'px'}
function pins(){const n={};let num=0;comments.forEach((m,k)=>{if(m.done||!m.id)return;if(m.by!=='ai')num++;if(m.page!==page.id||!node(m.id))return;const r=spotOf(m);if(!r)return;const sent=!unsent(m).length;if(m.area&&(r.w||r.h))box('area'+(sent?' sent':''),r);
 const c=m.area?1:n[m.id]=(n[m.id]||0)+1,p=el('div','pin'+(m.by==='ai'?' ai':sent?' sent':'')+(m.unread?' new':''),over);p.dataset.i=k;p.textContent=m.by==='ai'?'AI':num;p.title=m.text;const z=linesOf(m).pop();if(z.re)el('b','',p).textContent=z.re;p.style.left=r.x-20-(c-1)*18+'px';p.style.top=r.y-14+'px'})}

// What changed since the last Send, in words.
const flat=()=>{const o={};for(const p of doc.pages)(function w(l,up){l.forEach((n,k)=>{const{children,...rest}=n;o[n.id]={...rest,_up:up?up.id:'page '+p.name,_at:k,_name:n.name||n.text||n.type};if(children)w(children,n)})})(p.nodes,null);return copyOf(o)};
const WORD={w:'width',h:'height',x:'x',y:'y',r:'distance to the right',pad:'padding',lh:'line height',fill:'background',color:'colour',strokeW:'border',lines:'lines',talign:'text alignment',ruleL:'line start',ruleR:'line end',rule:'lines between rows',layout:'auto layout',align:'alignment',justify:'spacing',hide:'hidden',when:'look when a prop is on',bind:'text comes from prop',showIf:'visible when',size:'size',weight:'weight',gap:'gap',radius:'corners'};
function changes(){const a=base,b=flat(),L=[],f=v=>v===undefined?'none':typeof v==='object'?JSON.stringify(v):v,skip=['id','_name','v','of','lock','star'];
 for(const i in b){const o=a[i],n=b[i];if(!o){if(!b[n._up]||a[n._up])L.push('New: '+where(i,0)+(n.text?` “${tidy(n.text)}”`:''));continue}const d=[];
  for(const k of new Set([...Object.keys(o),...Object.keys(n)])){if(skip.includes(k)||JSON.stringify(o[k])===JSON.stringify(n[k]))continue;if(!upOf(i)&&(k==='x'||k==='y'||k==='_at'))continue;
   if(k==='_up')d.push('moved to '+(node(n._up)?.name||n._up));else if(k==='_at'){if(o._up===n._up&&flows(upOf(i)))d.push(`place ${o._at+1} → ${n._at+1}`)}
   else if(k==='rows'){if(o.rows.length!==n.rows.length)d.push(`${o.rows.length} rows → ${n.rows.length}`);else n.rows.forEach((r,j)=>{const was=o.props||propsOf(o);for(const q of new Set([...Object.keys(r),...Object.keys(o.rows[j])]))if((q[0]==='_'||r[q]===1||was.some(p=>p.k===q))&&JSON.stringify(r[q])!==JSON.stringify(o.rows[j][q]))d.push(q==='_own'?`only row ${j+1}: `+Object.entries(r[q]||{}).map(([k,v])=>`${node(k)?.name||'something'} ${f(v)}`).join(', '):`row ${j+1} ${q}: “${f(o.rows[j][q])}” → “${f(r[q])}”`)})}
   else if(k==='props'){const A=o.props||propsOf(o),B=n.props||[];B.forEach(p=>{const x=A.find(y=>y.k===p.k);if(!x)d.push(`new ${p.type==='flag'?'on/off':'text'} prop “${p.name}”`);else if(x.name!==p.name)d.push(`prop “${x.name}” is now “${p.name}”`)});A.forEach(p=>{if(!B.some(y=>y.k===p.k))d.push(`prop “${p.name}” deleted`)})}else d.push(`${WORD[k]||k} ${f(o[k])} → ${f(n[k])}`)}if(d.length)L.push(where(i,0).replace(/ \(row 1, .*\)$/,'')+': '+d.join(', '))}
 for(const i in a)if(!b[i]&&(!a[a[i]._up]||b[a[i]._up]||a[i]._up.startsWith?.('page ')))L.push('Deleted: '+a[i]._name);return L}
const waiting=()=>comments.some(m=>unsent(m).length)||changes().length>0;
async function post(list,edits){try{const r=await fetch('feedback',{method:'POST',headers:{'X-Canvas':'1'},body:JSON.stringify({comments:list.map(({m,l,re})=>re!==undefined?{key:m.key,on:spot(m),react:re,to:tidy(l.text)}:({key:m.key,on:spot(m),text:l.text,...(l===m?{}:{to:tidy(linesOf(m).filter(x=>x.by==='ai').pop()?.text||m.text)})})),changes:edits})});return r.ok}catch{return false}}
// Comments go out as soon as they are written. What fails stays unsent, and Send tries it again.
let sending=Promise.resolve();
const sendComments=()=>sending=sending.then(async()=>{const list=comments.flatMap(m=>unsent(m).map(l=>({m,l})));if(!list.length)return true;if(!await post(list,[])){say('Not sent. Check the connection, then press Send.');return false}list.forEach(({l})=>l.sent=true);save();refresh();say(listening?'Sent':'Sent. Say “look” in the chat, nobody is listening right now.');return true});
// Send is for changes made by hand, so that not every drag is news.
async function send(){closeNote();if(!await sendComments())return;const edits=changes();if(!edits.length)return say('Nothing new to send');if(!await post([],edits))return say('Not sent. Check the connection.');base=flat();save();refresh();say(listening?'Sent. On it!':'Sent. Say “look” in the chat, nobody is listening right now.')}
let listening=false,design=null;
function answer(t,go){const b=$('#answer');try{t?sessionStorage.answer=t:delete sessionStorage.answer}catch{}b.textContent='';b.classList.toggle('on',!!t);if(!t)return;el('span','',b).textContent=t;if(go)b.append(button('Show',()=>{answer('');const m=unread()[0];m?goThread(m):showStream()},{cls:'dark'}));b.append(button('Close',()=>answer(''),{icon:'plus',cls:'x'}))}
// What the AI wrote since the last look: an answer to everything, a reply, or a comment of its own.
function hear(l){if(!l.length||!ready)return;let text='',more=0;for(const x of l){heard=x.id;const t=Date.now();
  if(x.kind==='say'){text=x.text;for(const m of comments)if(m.by!=='ai'&&m.sent&&!unsent(m).length&&!linesOf(m).some(y=>y.by==='ai'))m.done=true;comments.forEach(m=>{if(!m.id)m.done=true});comments.push(keyed({by:'ai',sent:true,text:x.text,t,at:x.id}))}
  else if(x.kind==='reply'){const m=comments.find(m=>m.key===x.to);if(!m)continue;stamp(m);(m.more||=[]).push({by:'ai',text:x.text,at:x.id});m.t=t;m.unread=true;delete m.done;more++}
  else if(x.kind==='react'){const m=comments.find(m=>m.key===x.to),y=m&&lastOf(m,false);if(y)y.re=x.text}
  else if(x.on&&node(x.on.id)){comments.push(keyed({...x.on,by:'ai',sent:true,text:x.text,t,at:x.id,unread:true}));more++}}
 save();refresh();if(text||more)answer([text,more?more===1?'1 new comment':more+' new comments':''].filter(Boolean).join(' · '),more>0)}
async function listen(){try{const s=await(await fetch('status')).json();listening=s.listening;document.body.classList.toggle('heard',listening);
  hear((s.notes||[]).filter(x=>x.id>heard))
  design??=s.design;const busy=drag||td||note||document.activeElement?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||Object.values(drafts).some(t=>t.trim());
  if(design!==s.design&&!busy&&ready){clearTimeout(saving);await put();location.reload();return}}catch{}setTimeout(listen,2500)}
(async()=>{let s=null,ok=true;try{dark=!!localStorage.dark;hiding=JSON.parse(localStorage.sides||'null')||(innerWidth<900?{left:true,right:true}:{});cams=JSON.parse(localStorage.cams||'{}')}catch{}
 try{const r=await fetch('board');if(!r.ok)throw 0;s=await r.json()}catch{ok=false;say('Couldn’t load your board. Reload to try again.')}
 doc={pages:s?.pages||PAGES()};seen=[...(s?.seen||[])];comments=s?.comments||[];heard=s?.heard||0;index();const fresh_=unstack(),moved=fresh_.length;base=s?.base||flat();
 for(const x of EXTRA){const n=x.node();if(seen.includes(n.id)||IX.has(n.id))continue;let p=doc.pages.find(p=>p.id===x.page||p.name===x.page);if(!p)doc.pages.push(p={id:uid(),name:x.page,nodes:[]});delete n.of;delete n.v;settle(p,n);p.nodes.push(n);seen.push(n.id);fresh_.push(n.id);index();const f=flat();(function w(m){base[m.id]=f[m.id];(m.children||[]).forEach(w)})(n)}
 comments=comments.filter(m=>!m.id||IX.has(m.id));comments.forEach(keyed);const want=decodeURIComponent(location.hash.slice(1)).toLowerCase().replaceAll('-',' ');page=doc.pages.find(p=>p.name.toLowerCase()===want)||doc.pages.find(p=>p.id===s?.page)||doc.pages[0];ready=ok;if(moved||seen.length>(s?.seen||[]).length||!s)save();
 draw();panels();if(cams[page.id]){cam=cams[page.id];place()}else start();const here=fresh_.filter(i=>page.nodes.some(n=>n.id===i));if(here.length&&s){if(moved)fit(here);else{sel=here;reveal();sel=[];marks()}}try{if(sessionStorage.answer)answer(sessionStorage.answer)}catch{}document.fonts?.ready.then(()=>marks());listen()})();
addEventListener('hashchange',()=>{const w=decodeURIComponent(location.hash.slice(1)).toLowerCase().replaceAll('-',' '),p=doc.pages.find(p=>p.name.toLowerCase()===w);if(p)goPage(p.id)});
