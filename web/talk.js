// Comments, Send, and hearing back.
const tidy=t=>String(t??'').replace(/\s+/g,' ').trim().slice(0,60);
function where(i,row){const x=IX.get(i);if(!x)return'Something that is gone';const l=chain(i).filter((n,k,a)=>!(k&&k<a.length-1&&(n.type==='list'||a[k-1]?.type==='list'))),lst=listOf(i),r=lst?.rows[row],top=l[0],v=top.of?versions(top.of):[];
 return[x.page.name,...l.map((n,k)=>(n.name||tidy(n.text)||n.type)+(!k&&v.length>1?' v'+(v.indexOf(n)+1):''))].join(' › ')+(r&&lst.rows.length>1?` (row ${row+1}, “${tidy(r.subject||r.title||Object.values(r).find(z=>typeof z==='string'))}”)`:'')}
const drafts={};
function talk(){const i=sel[0],c0=comments.filter(m=>m.id===i).length,s=sect('Comments',c0?String(c0):'');if(sel.length>1){el('p','',s).textContent='Pick one thing to comment on it.';return}
 comments.forEach((m,k)=>{if(m.id!==i)return;const c=el('div','said'+(m.sent?' sent':''),s);el('span','',c).textContent=m.text;c.append(button('Delete comment',()=>{comments.splice(k,1);save();refresh()},{icon:'trash'}))});
 const t=el('textarea','',s);t.id='say-it';t.rows=2;t.placeholder='Such as “too big”. Enter adds it.';t.ariaLabel='Comment';t.value=drafts[i]||'';t.oninput=()=>drafts[i]=t.value;const add=()=>{const v=t.value.trim();if(!v)return;delete drafts[i];comments.push({id:i,row:selRow,page:page.id,text:v});save();refresh()};t.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();add()}if(e.key==='Escape')t.blur()};const r=el('div','row end',s);r.append(button('Add comment',add,{cls:'dark'}))}
function pins(){const n={};comments.forEach((m,k)=>{if(m.page!==page.id||!node(m.id)||!visible(rootOf(m.id)))return;const r=rect(m.id,m.row);if(!r)return;const c=n[m.id]=(n[m.id]||0)+1,p=el('div','pin'+(m.sent?' sent':''),over);p.dataset.i=k;p.textContent=k+1;p.title=m.text;p.style.left=r.x-20-(c-1)*18+'px';p.style.top=r.y-14+'px'})}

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
const waiting=()=>comments.some(m=>!m.sent)||changes().length>0;
async function send(){const list=comments.filter(m=>!m.sent),edits=changes();if(!list.length&&!edits.length)return say('Nothing new to send');
 try{const r=await fetch('feedback',{method:'POST',headers:{'X-Canvas':'1'},body:JSON.stringify({comments:list.map(m=>({on:where(m.id,m.row),text:m.text})),changes:edits})});if(!r.ok)throw 0}catch{return say('Not sent. Check the connection.')}
 list.forEach(m=>m.sent=true);base=flat();save();refresh();say(listening?'Sent. On it!':'Sent. Say “look” in the chat, nobody is listening right now.')}
let listening=false,design=null;
function answer(t){const b=$('#answer');try{t?sessionStorage.answer=t:delete sessionStorage.answer}catch{}b.textContent='';b.classList.toggle('on',!!t);if(!t)return;el('span','',b).textContent=t;b.append(button('Close',()=>answer(''),{icon:'plus',cls:'x'}))}
async function listen(){try{const s=await(await fetch('status')).json();listening=s.listening;document.body.classList.toggle('heard',listening);
  if(s.reply&&s.reply.id>heard){heard=s.reply.id;comments=comments.filter(m=>!m.sent);save();refresh();answer(s.reply.text)}
  design??=s.design;const busy=drag||td||document.activeElement?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||Object.values(drafts).some(t=>t.trim());
  if(design!==s.design&&!busy&&ready){clearTimeout(saving);await put();location.reload();return}}catch{}setTimeout(listen,2500)}
(async()=>{let s=null,ok=true;try{dark=!!localStorage.dark;hiding=JSON.parse(localStorage.sides||'null')||(innerWidth<900?{left:true,right:true}:{});cams=JSON.parse(localStorage.cams||'{}')}catch{}
 try{const r=await fetch('board');if(!r.ok)throw 0;s=await r.json()}catch{ok=false;say('Couldn’t load your board. Reload to try again.')}
 doc={pages:s?.pages||PAGES()};seen=s?.seen||[];comments=s?.comments||[];shown=s?.shown||{};heard=s?.heard||0;index();base=s?.base||flat();
 for(const x of EXTRA){const n=x.node();if(seen.includes(n.id)||IX.has(n.id))continue;let p=doc.pages.find(p=>p.id===x.page||p.name===x.page);if(!p)doc.pages.push(p={id:uid(),name:x.page,nodes:[]});p.nodes.push(n);seen.push(n.id);if(n.of)delete shown[n.of];index();const f=flat();(function w(m){base[m.id]=f[m.id];(m.children||[]).forEach(w)})(n)}
 comments=comments.filter(m=>IX.has(m.id));const want=decodeURIComponent(location.hash.slice(1)).toLowerCase().replaceAll('-',' ');page=doc.pages.find(p=>p.name.toLowerCase()===want)||doc.pages.find(p=>p.id===s?.page)||doc.pages[0];ready=ok;
 draw();panels();if(cams[page.id]){cam=cams[page.id];place()}else start();try{if(sessionStorage.answer)answer(sessionStorage.answer)}catch{}document.fonts?.ready.then(()=>marks());listen()})();
addEventListener('hashchange',()=>{const w=decodeURIComponent(location.hash.slice(1)).toLowerCase().replaceAll('-',' '),p=doc.pages.find(p=>p.name.toLowerCase()===w);if(p)goPage(p.id)});
