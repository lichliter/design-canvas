// The project's own part: colours, pages and ideas. The format is in SKILL.md, under "The format of start.js".
const TOKENS=[['paper','Paper'],['soft','Soft'],['line','Line'],['ink','Ink'],['text','Softer ink'],['muted','Muted'],['accent','Accent'],['lamp','Warm']];
const SHADOW={soft:'0 1px 2px #0000000f,0 2px 8px #0000000d',lift:'0 1px 2px #00000012,0 8px 24px #0000001a',float:'0 2px 4px #00000014,0 20px 60px #00000033'};
let made=0;const node_=(type,name,p,children)=>({id:p.id||'s'+(++made),type,name,...p,...(children?{children}:{})});
const Live=(name,src,p={})=>node_('live',name,{src,...p});
const F=(name,p={},children=[])=>node_('frame',name,p,children),T=(name,p={})=>node_('text',name,{size:16,weight:400,color:'ink',w:'hug',h:'hug',...p}),I=(icon,p={})=>node_('icon',icon,{icon,size:18,color:'muted',...p}),P=(name,src,p={})=>node_('image',name,{src,...p}),L=(name,rows,row,p={})=>node_('list',name,{rows,...p},[row]);
const ROWS=[
 {title:'Book the meeting room',note:'Ask for the one with the window',time:'9:30',today:1},
 {title:'Send Sam the draft',note:'Version two, without the appendix',time:'11:00',today:1},
 {title:'Water the plants',note:'The big one needs more',time:'Fri',done:1},
 {title:'Plan the team lunch',note:'Eight people, two vegetarian',time:'Mon'}];
const list=(name,x,p={})=>F(name,{x,y:0,w:402,h:'hug',layout:'col',fill:'paper',radius:14,clip:true,...p},[
 F('Header',{w:'fill',h:'hug',layout:'row',align:'center',justify:'between',pad:[20,20,12,20]},[T('Heading',{text:'To do',size:24,weight:600}),I('plus',{size:22,color:'accent'})]),
 L('List',ROWS,F('Row',{w:'fill',h:'hug',layout:'row',gap:12,pad:[12,20,12,20],when:{done:{opacity:55}}},[
  F('Box',{w:20,h:20},[I('circle',{size:20,x:0,y:0}),I('check',{size:12,x:4,y:4,color:'accent',showIf:'done'})]),
  F('Words',{w:'fill',h:'hug',layout:'col',gap:2},[T('Title',{bind:'title',w:'fill',lines:1,when:{today:{weight:600}}}),T('Note',{bind:'note',w:'fill',size:14,lines:1,color:'muted'})]),
  T('Time',{bind:'time',size:12,color:'muted',when:{today:{color:'accent'}}})]),
  {w:'fill',h:'hug',rule:'line',ruleL:52,ruleR:20,props:[{k:'today',name:'Today',type:'flag'},{k:'done',name:'Done',type:'flag'},{k:'title',name:'Title',type:'text'},{k:'note',name:'Note',type:'text'},{k:'time',name:'Time',type:'text'}]})]);
// The board as it starts.
const PAGES=()=>[{id:'list',name:'List',nodes:[list('Ours today',0,{id:'today'}),list('Play copy',460,{id:'play'})]}];
// Ideas added later: {page:'list',node:()=>list('Idea',0,{id:'idea-1',after:'play'})}. Each is added once, to the right of `after`.
// A change is a new frame beside the last one. Never edit or remove an older one.
const EXTRA=[];
