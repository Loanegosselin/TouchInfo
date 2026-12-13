(function(){
'use strict';
var W=60,H=40;
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var pl=function(n,one,many){return n+' '+(n===1?one:(many||one+'s'))};
var mn=function(s){var p=s.split(':');return +p[0]*60+ +p[1]};
var hhmm=function(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
var clean=function(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'')};

/* ---------- 3x5 pixel font (row-major, 3 columns x 5 rows) ---------- */
var FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
'0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',':':'000010000010000','-':'000000111000000','.':'000000000000010',' ':'000000000000000'};

/* ---------- Bitmap = the 60x40 grid of tactile dots ---------- */
function Bmp(){this.d=new Uint8Array(W*H);this.ox=0;this.oy=0}
Bmp.prototype.set=function(x,y,v){if(v===undefined)v=1;x=Math.round(x)+this.ox;y=Math.round(y)+this.oy;if(x>=0&&y>=0&&x<W&&y<H)this.d[y*W+x]=v};
Bmp.prototype.hline=function(x,y,n,v){for(var i=0;i<n;i++)this.set(x+i,y,v)};
Bmp.prototype.vline=function(x,y,n,v){for(var i=0;i<n;i++)this.set(x,y+i,v)};
Bmp.prototype.line=function(x0,y0,x1,y1,v){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  var dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;
  for(;;){this.set(x0,y0,v);if(x0===x1&&y0===y1)break;var e2=2*err;if(e2>=dy){err+=dy;x0+=sx}if(e2<=dx){err+=dx;y0+=sy}}};
Bmp.prototype.rect=function(x,y,w,h,fill,v){for(var j=0;j<h;j++)for(var i=0;i<w;i++){if(fill||i===0||j===0||i===w-1||j===h-1)this.set(x+i,y+j,v)}};
Bmp.prototype.circle=function(cx,cy,r,fill,v){for(var y=Math.floor(cy-r-1);y<=Math.ceil(cy+r+1);y++)for(var x=Math.floor(cx-r-1);x<=Math.ceil(cx+r+1);x++){var d=Math.hypot(x-cx,y-cy);if(fill?d<=r:Math.abs(d-r)<0.55)this.set(x,y,v)}};
Bmp.prototype.text=function(str,x,y,s,v){var cx=x;String(str).toUpperCase().split('').forEach(function(ch){var g=FONT[ch];if(g){for(var r=0;r<5;r++)for(var c=0;c<3;c++)if(g.charAt(r*3+c)==='1')this.rect(cx+c*s,y+r*s,s,s,true,v)}cx+=4*s}.bind(this))};
Bmp.prototype.icon=function(name,x,y){var f=ICONS[name];if(!f)return;this.ox+=x;this.oy+=y;f(this);this.ox-=x;this.oy-=y};
Bmp.prototype.dots=function(n,i){var gap=5,x0=Math.round(W/2-(n-1)*gap/2);for(var k=0;k<n;k++){var x=x0+k*gap;if(k===i)this.rect(x-1,37,3,3,true);else this.set(x,38)}};

/* ---------- 12x12 tactile pictograms ---------- */
var ICONS={
  book:function(b){b.rect(0,1,12,10);b.vline(6,1,10);b.hline(2,4,3);b.hline(2,6,3);b.hline(8,4,2);b.hline(8,6,2)},
  clock:function(b){b.circle(6,6,5.4);b.vline(6,2,5);b.hline(6,6,3)},
  alert:function(b){b.line(6,0,0,11);b.line(6,0,11,11);b.hline(0,11,12);b.vline(6,4,4);b.set(6,9)},
  door:function(b){b.rect(1,0,9,12);b.set(7,6);b.set(7,7)},
  doc:function(b){b.rect(1,0,10,12);b.hline(3,3,6);b.hline(3,5,6);b.hline(3,7,6);b.hline(3,9,3)},
  bell:function(b){b.hline(4,1,4);b.line(3,2,2,4);b.line(8,2,9,4);b.vline(2,4,5);b.vline(9,4,5);b.hline(0,9,12);b.hline(5,11,2)},
  arrow:function(b){b.hline(0,6,11);b.line(11,6,7,2);b.line(11,6,7,10)},
  sun:function(b){b.circle(6,6,2,true);b.vline(6,0,2);b.vline(6,9,3);b.hline(0,6,2);b.hline(9,6,3);b.set(2,2);b.set(10,2);b.set(2,10);b.set(10,10)},
  cloud:function(b){b.circle(4,7,3,true);b.circle(8,5,4,true);b.rect(2,8,9,3,true)},
  rain:function(b){b.circle(4,5,3,true);b.circle(8,4,4,true);b.rect(2,7,9,3,true);b.line(3,10,2,12);b.line(7,10,6,12);b.line(11,10,10,12)},
  snow:function(b){b.circle(4,4,3,true);b.circle(8,4,4,true);b.rect(2,6,9,3,true);b.set(3,11);b.set(7,11);b.set(11,11)},
  calendar:function(b){b.rect(0,1,12,11);b.hline(0,4,12);b.vline(3,0,2);b.vline(8,0,2);b.set(3,7);b.set(6,7);b.set(9,7);b.set(3,9);b.set(6,9)},
  pin:function(b){b.circle(6,4,4);b.line(2,6,6,11);b.line(10,6,6,11);b.set(6,4)},
  check:function(b){b.line(1,6,4,9);b.line(4,9,10,2);b.line(1,5,4,8);b.line(4,8,10,1)},
  news:function(b){b.rect(0,1,12,10);b.rect(2,3,4,3,true);b.hline(7,3,3);b.hline(7,5,3);b.hline(2,8,8)},
  phone:function(b){b.line(2,2,10,10);b.rect(0,0,4,3,true);b.rect(8,9,4,3,true)}
};
var KIND_ICON={lecture:'book',lab:'doc',exam:'alert'};
var KIND_LABEL={lecture:'Lecture',lab:'Lab session',exam:'Exam'};

/* ---------- Hanyang HY-ON data (loaded from the local Canvas API relay) ---------- */
var DAYS=['monday','tuesday','wednesday','thursday','friday'];
var COURSE_SHORTCUTS={'HY22383':'ELE','HY22669':'HCI','HY24592':'SOF','HY20255':'HIS'};
var COURSE_SPOKEN_NAMES={'HY22383':'Electronic Circuits and Lab','HY22669':'Human-Computer Interaction','HY24592':'Practical Software Development','HY20255':'Korean Culture and History'};
var NOW={day:0,min:0};
var C={},EVENTS=[],ASGS=[],ANNS=[],MATS=[];
var LMS_STATUS='Hanyang HY-ON is not connected';
var LMS_SYNCING=false;
var NEWS=[
  {t:'Summer course registration opens Monday',icons:['calendar','pin']},
  {t:'The library extends its opening hours during exams',icons:['book','clock']},
  {t:'Construction in front of Building B until Friday',icons:['alert','pin']}
];
var WEATHER_DEFAULT={latitude:37.32,longitude:126.83,name:'Ansan (default)'};
var WEATHER_DAYS=['Today','Tomorrow','In two days'];
var WEATHER_ITEMS=[],WEATHER_STATUS='Loading live weather...';
var PHONE_RELAY_URL='http://127.0.0.1:8787',PHONE_NOTIFICATION_LIMIT=30;
var PHONE_NOTIFICATIONS=[],PHONE_RELAY_STATUS='Phone relay not connected';

/* ---------- Campus map (fictional layout on the 60x40 grid, 1 unit = 5 m) ---------- */
var BUILDINGS=[
  {id:'A',name:'Building A · Administration',dn:'Building A door',x:4,y:8,w:9,h:10,door:[8,17],road:[8,20]},
  {id:'B',name:'Building B · Electrical Engineering',dn:'Building B door',x:18,y:8,w:10,h:10,door:[20,17],road:[20,20]},
  {id:'C',name:'Building C · Computer Science',dn:'Building C door',x:32,y:8,w:10,h:10,door:[39,17],road:[39,20]},
  {id:'L',name:'Library',dn:'library door',x:48,y:8,w:9,h:10,door:[50,17],road:[50,20]},
  {id:'D',name:'Building D · Languages',dn:'Building D door',x:18,y:22,w:10,h:10,door:[26,22],road:[26,20]},
  {id:'K',name:'Cafeteria',dn:'cafeteria door',x:32,y:22,w:10,h:9,door:[35,22],road:[35,20]},
  {id:'G',name:'Gym',dn:'gym door',x:48,y:22,w:9,h:10,door:[55,22],road:[55,20]}
];
var NODEPOS={entry:[2,20],j1:[15,20],j3:[45,20],east:[58,20],n1:[15,6],s1:[15,34],n3:[45,6],s3:[45,34]};
var ADJ={};
function addEdge(a,b){var d=Math.abs(NODEPOS[a][0]-NODEPOS[b][0])+Math.abs(NODEPOS[a][1]-NODEPOS[b][1]);(ADJ[a]=ADJ[a]||[]).push([b,d]);(ADJ[b]=ADJ[b]||[]).push([a,d])}
BUILDINGS.forEach(function(b){NODEPOS['r_'+b.id]=b.road;NODEPOS['d_'+b.id]=b.door});
(function(){
  var h=['entry','j1','j3','east'].concat(BUILDINGS.map(function(b){return 'r_'+b.id}));
  h.sort(function(a,b){return NODEPOS[a][0]-NODEPOS[b][0]});
  for(var i=0;i<h.length-1;i++)addEdge(h[i],h[i+1]);
  addEdge('n1','j1');addEdge('j1','s1');addEdge('n3','j3');addEdge('j3','s3');
  BUILDINGS.forEach(function(b){addEdge('r_'+b.id,'d_'+b.id)});
})();
var HEAD={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
var HEADNAME={N:'north',E:'east',S:'south',W:'west'};
function routeFor(startId,destId){
  var s=startId==='entry'?'entry':'d_'+startId,t='d_'+destId,dist={},prev={},todo=Object.keys(NODEPOS);
  todo.forEach(function(k){dist[k]=Infinity});dist[s]=0;
  while(todo.length){
    todo.sort(function(a,b){return dist[a]-dist[b]});var u=todo.shift();
    if(u===t||dist[u]===Infinity)break;
    (ADJ[u]||[]).forEach(function(e){var alt=dist[u]+e[1];if(alt<dist[e[0]]){dist[e[0]]=alt;prev[e[0]]=u}});
  }
  var ids=[t];while(ids[0]!==s&&prev[ids[0]]){ids.unshift(prev[ids[0]])}
  var pts=ids.map(function(k){return NODEPOS[k]});
  var bs=BUILDINGS.filter(function(b){return b.id===startId})[0],bd=BUILDINGS.filter(function(b){return b.id===destId})[0];
  var from=startId==='entry'?'the main entrance':'the '+bs.dn;
  if(startId===destId)return{pts:pts,text:'You are already at the '+bd.dn+'.',steps:['You are already at the '+bd.dn+'.']};
  var segs=[];
  for(var i=0;i<pts.length-1;i++){
    var dx=pts[i+1][0]-pts[i][0],dy=pts[i+1][1]-pts[i][1];if(!dx&&!dy)continue;
    var h=Math.abs(dx)>=Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N'),len=Math.abs(dx)+Math.abs(dy);
    if(segs.length&&segs[segs.length-1].h===h)segs[segs.length-1].len+=len;else segs.push({h:h,len:len});
  }
  var steps=segs.map(function(sg,i){
    var m=Math.max(5,Math.round(sg.len)*5);
    if(i===0)return 'From '+from+', walk '+m+' meters '+HEADNAME[sg.h]+'.';
    var a=HEAD[segs[i-1].h],b=HEAD[sg.h],cr=a[0]*b[1]-a[1]*b[0];
    return 'Turn '+(cr>0?'right':'left')+', then walk '+m+' meters '+HEADNAME[sg.h]+'.';
  });
  steps.push('You arrive at the '+bd.dn+'.');
  return{pts:pts,text:steps.join(' '),steps:steps};
}

/* ---------- Tree ---------- */
var TREE={id:'root',label:'TouchInfo Campus',children:[
  {id:'dash',label:'Today',type:'dash'},
  {id:'courses',label:'My courses',type:'courses',children:[]},
  {id:'week',label:'Week',type:'week'},
  {id:'map',label:'Campus map',type:'map'},
  {id:'modules',label:'Optional modules',type:'folder',children:[
    {id:'weather',label:'Weather',type:'weather'},{id:'news',label:'News',type:'news'},
    {id:'phoneNotifications',label:'Phone notifications',type:'phoneNotifications'},{id:'notes',label:'Notes',type:'notes'}]}
]};
var NODES={};
function indexTree(n,p){NODES[n.id]=n;n.parent=p||null;(n.children||[]).forEach(function(c){indexTree(c,n)})}
function loadCustom(){try{var a=JSON.parse(localStorage.getItem('ti-custom')||'[]');a.forEach(function(x){var p=NODES[x.parent];if(p&&!NODES[x.id]){(p.children=p.children||[]).push({id:x.id,label:x.label,text:x.text,type:'note',custom:true});NODES[x.id]=1}});}catch(e){}indexTree(TREE)}
function saveCustom(){try{var out=[];(function w(n){(n.children||[]).forEach(function(c){if(c.custom)out.push({id:c.id,parent:n.id,label:c.label,text:c.text||''});w(c)})})(TREE);localStorage.setItem('ti-custom',JSON.stringify(out))}catch(e){}}
indexTree(TREE);loadCustom();
function rebuildCourseTree(){
  var coursesNode=TREE.children.filter(function(n){return n.id==='courses'})[0];
  coursesNode.children=Object.keys(C).map(function(k){return{id:'c-'+k,label:C[k].code+' · '+C[k].name,type:'course',course:k,children:[
    {id:k+'-ann',label:'Announcements',type:'announcements',course:k},
    {id:k+'-asg',label:'Assignments',type:'assignments',course:k},
    {id:k+'-mat',label:'Materials',type:'materials',course:k}]};});
  NODES={};indexTree(TREE);loadCustom();
}

var S={nodeId:'dash',idx:0,mode:'both',start:'entry',expanded:{root:1,courses:1},speaking:false,bmp:new Bmp(),count:1,menuNodeId:null,menuOffset:0};

/* ---------- Derived data ---------- */
function evOf(d){return EVENTS.filter(function(e){return e.d===d}).sort(function(a,b){return mn(a.s)-mn(b.s)})}
function nextEvents(){var out=[];for(var o=0;o<5;o++){var d=(NOW.day+o)%5;evOf(d).forEach(function(e){if(o>0||mn(e.s)>NOW.min)out.push(Object.assign({off:o},e))})}return out}
function deadlines(){return ASGS.filter(function(a){return !a.done&&a.d!==null}).sort(function(a,b){return a.d-b.d})}
function dueText(d){return d===null?'no due date':d<0?'overdue by '+Math.abs(d)+' days':d===0?'today':d===1?'tomorrow':'in '+d+' days'}
function deadlineBadge(d){return d===null?'Open':d<0?'Late '+Math.abs(d)+'d':'D-'+d}
function noEventsText(){return LMS_STATUS.indexOf('Hanyang HY-ON connected')===0?'No class events published to the HY-ON calendar.':'No class events available.'}
function padCourseShortcut(k){var code=String(C[k]&&C[k].code||'');return COURSE_SHORTCUTS[code]||code.slice(-3)}
function spokenCourseName(k){var course=C[k],code=String(course&&course.code||'');return COURSE_SPOKEN_NAMES[code]||String(course&&course.name||'')}
function assignmentWeekDay(a){
  if(a.weekDay!==undefined)return a.weekDay;
  if(a.d===null)return null;
  var weekdayLabel=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',weekday:'short'}).format(new Date());
  var weekday={Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5,Sun:6}[weekdayLabel];
  if(weekday<5){return a.d>=0&&a.d<=4-weekday?weekday+a.d:null}
  var toMonday=weekday===6?1:2;
  return a.d>=toMonday&&a.d<=toMonday+4?a.d-toMonday:null;
}
function topOf(n){var x=n;while(x.parent&&x.parent.id!=='root')x=x.parent;return x}

/* ---------- Pad screens: each node gives a list of items the user browses ---------- */
function drawAnn(a){return function(b){
  b.icon('bell',2,2);b.text(padCourseShortcut(a.c),18,3,2);
  if(a.room){b.icon('door',2,20);b.icon('arrow',16,20);b.text(a.room,30,21,2)}else{b.text('NEW',18,22,2)}
}}
function itemEvent(e){return{title:'Next class',speech:'Next class: '+spokenCourseName(e.c)+', '+(e.off?cap(DAYS[(NOW.day+e.off)%5]):'today')+' at '+e.s+', room '+e.r+'.'+(e.from?' Warning, the room has changed. It is no longer room '+e.from+'.':''),
  draw:function(b){b.icon(KIND_ICON[e.k],2,2);b.text(e.s,18,3,2);b.icon(e.from?'alert':'door',2,20);b.text(e.r,18,21,2)}}}
function itemDeadline(a){return{title:a.d===null?'Assignment':a.d<0?'Overdue assignment':'Assignment due',speech:spokenCourseName(a.c)+' assignment: '+a.t+', '+(a.d===null?'no due date':('due '+a.when+', '+dueText(a.d)))+'.',
  draw:function(b){b.icon('doc',2,2);b.text(a.d===null?'OPEN':a.d<0?'L-'+Math.abs(a.d):'D-'+a.d,18,2,3);b.icon(a.d!==null&&a.d<=1?'alert':'clock',2,20);b.text(padCourseShortcut(a.c),18,22,2)}}}
function itemAnn(a){return{title:'Announcement · '+C[a.c].code,speech:'Announcement for '+spokenCourseName(a.c)+': '+a.t+'. '+a.body,draw:drawAnn(a)}}
function phoneNotificationLabel(n){return n.type==='call'?'Missed call':n.type==='message'?'Message':'Alert'}
function phoneNotificationSummary(n){
  if(n.type==='call')return n.sender?'Missed call from '+n.sender+'.':'Missed call.';
  if(n.type==='message')return 'Message from '+(n.sender||'unknown')+' on '+n.app+(n.text?': '+n.text:'.');
  return 'Alert from '+n.app+(n.text?': '+n.text:'.');
}
function drawPhoneNotificationGlyph(b,type){
  if(type==='message'){
    b.rect(4,12,22,16,false);b.line(4,12,15,20);b.line(15,20,26,12);
  }else if(type==='call'){
    b.line(7,12,22,27);b.rect(4,10,6,5,true);b.rect(19,24,6,5,true);
  }else{
    b.line(15,8,3,29);b.line(3,29,27,29);b.line(27,29,15,8);
    b.vline(15,15,7);b.set(15,25);
  }
}
function itemPhoneNotification(n,total){return{title:'Notification',speech:phoneNotificationSummary(n),draw:function(b){
  drawPhoneNotificationGlyph(b,n.type);
  b.text(String(Math.min(total,99)),36,13,3);
}}}
function itemNote(n){return{title:n.label,speech:n.label+'. '+(n.text||'No details.'),draw:function(b){b.icon('doc',2,2);b.text(clean(n.label).slice(0,3),18,2,3)}}}
function emptyItem(){return{title:'Nothing to show',speech:'Nothing to show here for now.',draw:function(b){b.icon('check',24,14)}}}
function drawMap(b,dest,r){
  BUILDINGS.forEach(function(bl){b.rect(bl.x,bl.y,bl.w,bl.h,bl.id===dest.id,1)});
  BUILDINGS.forEach(function(bl){b.text(bl.id,bl.x+Math.floor((bl.w-3)/2),bl.y+Math.floor((bl.h-5)/2),1,bl.id===dest.id?0:1)});
  BUILDINGS.forEach(function(bl){b.set(bl.door[0],bl.door[1],0)});
  var n=0;
  for(var i=0;i<r.pts.length-1;i++){
    var x0=r.pts[i][0],y0=r.pts[i][1],x1=r.pts[i+1][0],y1=r.pts[i+1][1],dx=Math.sign(x1-x0),dy=Math.sign(y1-y0),x=x0,y=y0;
    for(;;){if(n%2===0)b.set(x,y,1);n++;if(x===x1&&y===y1)break;x+=dx;y+=dy}
  }
  b.rect(r.pts[0][0]-1,r.pts[0][1]-1,3,3,true,1);
}
var BUILD={
  dash:function(){var o=[],e=nextEvents()[0],d=deadlines()[0],a=ANNS.filter(function(x){return x.urgent})[0]||ANNS[0];if(e)o.push(itemEvent(e));if(d)o.push(itemDeadline(d));if(a)o.push(itemAnn(a));return o},
  courses:function(){return Object.keys(C).map(function(k){var td=ASGS.filter(function(a){return a.c===k&&!a.done}).length,an=ANNS.filter(function(a){return a.c===k}).length;
    return{title:C[k].code+' · '+C[k].name,speech:spokenCourseName(k)+'. '+pl(td,'assignment')+' due, '+pl(an,'announcement')+'.',
    draw:function(b){b.icon('book',2,2);b.text(padCourseShortcut(k),18,2,3);b.icon('doc',2,20);b.text(String(Math.min(td,9)),16,22,2);b.icon('bell',30,20);b.text(String(Math.min(an,9)),44,22,2)}}})},
  course:function(n){var o=[],e=nextEvents().filter(function(x){return x.c===n.course})[0],d=deadlines().filter(function(x){return x.c===n.course})[0],a=ANNS.filter(function(x){return x.c===n.course})[0];
    if(e)o.push(itemEvent(e));if(d)o.push(itemDeadline(d));if(a)o.push(itemAnn(a));return o},
  announcements:function(n){return ANNS.filter(function(a){return a.c===n.course}).map(itemAnn)},
  assignments:function(n){return ASGS.filter(function(a){return a.c===n.course}).map(function(a){return a.done?{title:'Assignment submitted',speech:a.t+': already submitted.',draw:function(b){b.icon('doc',2,2);b.text('OK',18,2,3);b.icon('check',2,20);b.text(padCourseShortcut(a.c),18,22,2)}}:itemDeadline(a)})},
  materials:function(n){return MATS.filter(function(m){return m.c===n.course}).map(function(m){return{title:'Material · module '+m.w,speech:'Module '+m.w+' material: '+m.t+'.',draw:function(b){b.icon('book',2,2);b.text('M'+m.w,18,2,3);b.text(padCourseShortcut(m.c),18,22,2)}}})},
  week:function(){return DAYS.map(function(dn,d){var ev=evOf(d),due=ASGS.filter(function(a){return !a.done&&assignmentWeekDay(a)===d}),entries=ev.map(function(e){return{type:'event',value:e}}).concat(due.map(function(a){return{type:'assignment',value:a}})),speech=[];
    if(ev.length)speech.push(pl(ev.length,'class','classes')+'. '+ev.map(function(e){return e.s+', '+spokenCourseName(e.c)+', room '+e.r+(e.from?', room changed':'')}).join('. ')+'.');
    if(due.length)speech.push(pl(due.length,'assignment','assignments')+' due. '+due.map(function(a){return a.t+', '+a.when}).join('. ')+'.');
    if(!speech.length)speech.push(noEventsText());
    return{title:cap(dn),speech:cap(dn)+': '+speech.join(' '),
    draw:function(b){if(!entries.length){b.icon('check',24,14);return}entries.slice(0,3).forEach(function(entry,i){var y=i*12;if(entry.type==='event'){var e=entry.value;b.text(e.s,1,y+3,1);b.icon(e.from?'alert':KIND_ICON[e.k],24,y);b.text(e.r,40,y+3,1)}else{var a=entry.value;b.icon('doc',24,y);b.text(padCourseShortcut(a.c),40,y+3,1)}})}}})},
  map:function(){return BUILDINGS.map(function(bl){var r=routeFor(S.start,bl.id);return{title:bl.name,speech:bl.name+'. '+r.text,draw:function(b){drawMap(b,bl,r)}}})},
  weather:function(){return weatherPadItems()},
  news:function(){return NEWS.map(function(x){return{title:'News',speech:x.t+'.',draw:function(b){b.icon('news',2,2);x.icons.forEach(function(ic,i){b.icon(ic,2+i*16,20)})}}})},
  phoneNotifications:function(){return PHONE_NOTIFICATIONS.map(function(n){return itemPhoneNotification(n,PHONE_NOTIFICATIONS.length)})},
  folder:function(n){return(n.children||[]).filter(function(c){return !c.custom}).map(function(c){var ic=c.type==='weather'?'sun':c.type==='news'?'news':'doc';return{title:c.label,speech:c.label+'.',draw:function(b){b.icon(ic,2,2);b.text(clean(c.label).slice(0,3),18,2,3)}}})},
  notes:function(){return[]},
  note:function(n){return[itemNote(n)]}
};
function padItems(n){
  var o=(BUILD[n.type]?BUILD[n.type](n):[]);
  if(n.type!=='note')o=o.concat((n.children||[]).filter(function(c){return c.custom}).map(itemNote));
  return o.length?o:[emptyItem()];
}

/* ---------- Live weather ---------- */
function weatherCondition(code){
  if(code===0||code===1)return'sunny';
  if(code===2||code===3||code===45||code===48)return'cloudy';
  if((code>=71&&code<=77)||code===85||code===86)return'snowy';
  if((code>=51&&code<=67)||(code>=80&&code<=82)||code>=95)return'rainy';
  return'cloudy';
}
function weatherIcon(condition){return condition==='sunny'?'sun':condition==='rainy'?'rain':condition==='snowy'?'snow':'cloud'}
function weatherLocation(){
  if(!navigator.geolocation)return Promise.resolve(WEATHER_DEFAULT);
  return new Promise(function(resolve){
    navigator.geolocation.getCurrentPosition(function(position){
      resolve({latitude:position.coords.latitude,longitude:position.coords.longitude,name:'Your location'});
    },function(){resolve(WEATHER_DEFAULT)},{timeout:5000,maximumAge:600000});
  });
}
function parseWeatherResponse(data){
  var daily=data&&data.daily;
  if(!daily||!Array.isArray(daily.time)||!Array.isArray(daily.weather_code)||!Array.isArray(daily.temperature_2m_max)||!daily.time.length){
    throw new Error('Invalid Open-Meteo response');
  }
  return daily.time.slice(0,3).map(function(date,index){
    var current=index===0&&data.current&&Number.isFinite(data.current.temperature_2m)&&Number.isFinite(data.current.weather_code);
    var code=current?data.current.weather_code:daily.weather_code[index];
    var temperature=current?data.current.temperature_2m:daily.temperature_2m_max[index];
    if(!Number.isFinite(code)||!Number.isFinite(temperature))throw new Error('Incomplete Open-Meteo forecast');
    return{id:'weather-'+date,date:date,day:WEATHER_DAYS[index]||date,condition:weatherCondition(code),temperature:Math.round(temperature)};
  });
}
function weatherPadItems(){
  if(!WEATHER_ITEMS.length){
    var loading=WEATHER_STATUS.indexOf('Loading')===0;
    return[{title:loading?'Loading weather':'Weather unavailable',speech:loading?'Loading live weather forecast.':'Live weather is unavailable. Check the internet connection and retry from the Weather page.',draw:function(b){b.icon(loading?'cloud':'alert',4,14)}}];
  }
  return WEATHER_ITEMS.map(function(weather){
    return{title:weather.day,speech:weather.day+', '+weather.condition+', '+weather.temperature+' degrees Celsius.',draw:function(b){
      var value=String(weather.temperature),scale=value.length>2?2:3;
      b.icon(weatherIcon(weather.condition),4,14);b.text(value,23,12,scale);b.circle(49,13,2,false,1);b.text('C',53,12,2);
    }};
  });
}
function loadWeather(){
  WEATHER_ITEMS=[];WEATHER_STATUS='Loading live weather...';
  if(S.nodeId==='weather')renderAll(false);
  weatherLocation().then(function(location){
    var url='https://api.open-meteo.com/v1/forecast?latitude='+location.latitude.toFixed(3)+
      '&longitude='+location.longitude.toFixed(3)+
      '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=3';
    return fetch(url).then(function(response){
      if(!response.ok)throw new Error('HTTP '+response.status);
      return response.json();
    }).then(function(data){return{items:parseWeatherResponse(data),location:location}});
  }).then(function(result){
    WEATHER_ITEMS=result.items;WEATHER_STATUS='Live weather · '+result.location.name;
  }).catch(function(error){
    console.error('Could not load live weather:',error);
    WEATHER_STATUS='Live weather unavailable: '+(error&&error.message?error.message:'request failed');
  }).then(function(){
    if(S.nodeId==='weather')renderAll(false);
  });
}

/* ---------- Pad rendering ---------- */
var canvas=$('#padCanvas'),ctx=canvas.getContext?canvas.getContext('2d'):null;
function paint(b,msg){
  if(!ctx)return;
  ctx.fillStyle='#1d2a27';ctx.fillRect(0,0,600,400);
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
    var on=b.d[y*W+x];ctx.beginPath();ctx.arc(x*10+5,y*10+5,on?4:1.6,0,6.2832);ctx.fillStyle=on?'#f0f5f1':'#33433e';ctx.fill();
  }
  if(msg){ctx.fillStyle='#9fb0aa';ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText(msg,300,205)}
}
function menuEntries(){
  if(S.menuNodeId==='feedback')return[{kind:'back',label:'Back'}].concat(
    [{value:'tactile',label:'Touch'},{value:'audio',label:'Voice'},{value:'both',label:'Both'}].map(function(m){
      return{kind:'mode',value:m.value,label:m.label+(S.mode===m.value?' (current)':'')}
    }));
  var n=NODES[S.menuNodeId],entries=[];
  if(n.id!=='root')entries.push({kind:'back',label:'Back'});
  if(n.id!=='root'&&(BUILD[n.type]||VIEWS[n.type]))entries.push({kind:'view',node:n,label:'Open '+nodeDisplayLabel(n),speechLabel:'Open '+spokenNodeDisplayLabel(n)});
  (n.children||[]).forEach(function(c){entries.push({kind:'node',node:c,label:nodeDisplayLabel(c),speechLabel:spokenNodeDisplayLabel(c)})});
  if(n.id==='root')entries.push({kind:'feedback',label:'Feedback: '+cap(S.mode==='tactile'?'touch':S.mode==='audio'?'voice':'both')});
  return entries;
}
function drawMenu(b,entries,offset){
  var context=S.menuNodeId==='feedback'?'FEEDBACK':S.menuNodeId==='root'?'CAMPUS':clean(NODES[S.menuNodeId].label).slice(0,13);
  b.text('MENU',1,1,1);b.text(context,22,1,1);
  entries.slice(offset,offset+4).forEach(function(entry,i){
    var y=8+i*8;
    b.text(String(i+1),1,y,1);
    b.text(clean(entry.label).slice(0,12),8,y,1);
  });
}
function setCategoryButtons(entries,offset){
  var labels={dash:'Today',courses:'Courses',week:'Week',map:'Campus'};
  document.querySelectorAll('.cat').forEach(function(button,i){
    var span=button.querySelector('span'),entry=entries&&entries[offset+i];
    span.textContent=entry?entry.label:labels[button.dataset.cat];
    button.disabled=!!entries&&!entry;
    button.setAttribute('aria-label',entry?'Select option '+(i+1)+': '+entry.label:entries?'No menu option':'Open '+labels[button.dataset.cat]);
    button.setAttribute('aria-pressed',String(!entries&&button.dataset.cat===topOf(NODES[S.nodeId]).id));
  });
}
function renderMenuPad(speakNow){
  var entries=menuEntries();
  var pages=Math.ceil(entries.length/4),maxOffset=(pages-1)*4;
  S.menuOffset=Math.min(Math.max(0,S.menuOffset),maxOffset);
  var pageEntries=entries.slice(S.menuOffset,S.menuOffset+4),b=new Bmp();
  var speech=pageEntries.map(function(entry,i){return'Button '+(i+1)+': '+(entry.speechLabel||entry.label)+'.'}).join(' ')+' Use a square button to choose, or the triangles to browse.';
  if(S.mode!=='audio')drawMenu(b,entries,S.menuOffset);
  S.bmp=b;S.count=entries.length;S.speech=speech;S.title='Navigation menu';
  paint(b,S.mode==='audio'?'Voice mode: navigation menu':'');
  $('#padTitle').textContent='Navigation menu';
  $('#padCount').textContent=(S.menuOffset+1)+'–'+(S.menuOffset+pageEntries.length)+' / '+entries.length;
  $('#said').textContent=speech;
  setCategoryButtons(entries,S.menuOffset);
  stopSpeak();
  if(ble.chr)sendFrame(b);
  if(speakNow&&S.mode!=='tactile')speak(speech);
}
function renderPad(speakNow){
  if(S.menuNodeId){renderMenuPad(speakNow);return}
  var n=NODES[S.nodeId],items=padItems(n);
  S.idx=Math.min(Math.max(S.idx,0),items.length-1);S.count=items.length;
  var it=items[S.idx],b=new Bmp();
  if(S.mode!=='audio'){it.draw(b);if(items.length>1)b.dots(items.length,S.idx)}
  S.bmp=b;paint(b,S.mode==='audio'?'Voice mode: surface at rest':'');
  $('#padTitle').textContent=it.title||n.label;
  $('#padCount').textContent=(S.idx+1)+' / '+items.length;
  $('#said').textContent=it.speech;
  setCategoryButtons(null,0);
  S.speech=it.speech;S.title=it.title||n.label;
  if(ble.chr)sendFrame(b);
  if(speakNow&&S.mode!=='tactile')speak(it.speech);
}
function speak(t){try{var s=window.speechSynthesis;if(!s)return;s.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.95;u.onend=u.onerror=function(){S.speaking=false};S.speaking=true;s.speak(u)}catch(e){S.speaking=false}}
function stopSpeak(){try{if(window.speechSynthesis)window.speechSynthesis.cancel()}catch(e){}S.speaking=false}

/* ---------- Content views ---------- */
function pill(t,k){return '<span class="pill'+(k?' pill--'+k:'')+'">'+esc(t)+'</span>'}
function row(main,meta,right,attrs,on){return '<button type="button" class="row'+(on?' is-on':'')+'" '+(attrs||'')+'><span class="row-main"><span class="row-t">'+main+'</span>'+(meta?'<span class="row-m">'+meta+'</span>':'')+'</span>'+(right?'<span class="row-r">'+right+'</span>':'')+'</button>'}
function crumb(n){var a=[],x=n;while(x&&x.id!=='root'){a.unshift(x.label);x=x.parent}return a.map(esc).join(' / ')}
function head(n,sub){return '<header class="vh"><p class="crumb">'+crumb(n)+'</p><h2>'+esc(n.label)+'</h2>'+(sub?'<p class="sub">'+sub+'</p>':'')+'</header>'}
function evRow(e,withDay){var hasRoom=e.r&&e.r!=='Room not listed';return row(esc((withDay?cap(DAYS[e.d])+' · ':'')+e.s+'–'+e.e+' · '+C[e.c].name),esc(KIND_LABEL[e.k]+' · room '+e.r+(e.from?' (was: '+e.from+')':'')),(e.from?pill('Room changed','warn'):'')+(hasRoom?pill('Route','on'):''),hasRoom?'data-route="'+e.r.charAt(0)+'"':'')}
function customList(n){var cs=(n.children||[]).filter(function(c){return c.custom});if(!cs.length)return '';return '<section class="panel" style="margin-top:12px"><h3>Added items</h3>'+cs.map(function(c){return row(esc(c.label),esc(c.text||''),'','data-goto="'+c.id+'"')}).join('')+'</section>'}
function lmsStatusPanel(){if(LMS_STATUS.indexOf('Hanyang HY-ON unavailable:')!==0)return '';return '<section class="panel"><p class="note">'+esc(LMS_STATUS)+'</p><button type="button" class="btn btn--ghost" data-lms-sync>Retry Hanyang sync</button></section>'}
var VIEWS={
  dash:function(n){
    var ev=nextEvents().filter(function(e){return e.off===0}),dl=deadlines(),ua=ANNS.filter(function(a){return a.urgent})[0]||ANNS[0];
    return head(n)+
    '<div class="cards">'+
    '<section class="panel"><div class="panel-h"><h3>Classes left today</h3><button type="button" class="mini" data-idx="0">On the DotPad</button></div>'+(ev.length?ev.map(function(e){return evRow(e)}).join(''):'<p class="note">'+noEventsText()+'</p>')+'</section>'+
    '<section class="panel"><div class="panel-h"><h3>Assignments due</h3><button type="button" class="mini" data-idx="1">On the DotPad</button></div>'+dl.map(function(a){return row(esc(a.t),esc(C[a.c].code+' · '+a.when),pill(deadlineBadge(a.d),a.d<=1?'danger':''),'data-goto="'+a.c+'-asg"')}).join('')+(dl.length?'':'<p class="note">No upcoming assignments.</p>')+'</section>'+
    '<section class="panel"><div class="panel-h"><h3>Important announcement</h3><button type="button" class="mini" data-idx="2">On the DotPad</button></div>'+(ua?row(esc(ua.t),esc(C[ua.c].code+' · '+ua.body),ua.urgent?pill('Urgent','danger'):'','data-goto="'+ua.c+'-ann"'):'<p class="note">No announcements available.</p>')+'</section>'+
    '</div>'+lmsStatusPanel()+customList(n)},
  courses:function(n){var keys=Object.keys(C);return head(n,'Each course groups its announcements, assignments and materials.')+(keys.length?'<div class="cards">'+keys.map(function(k,i){var td=ASGS.filter(function(a){return a.c===k&&!a.done&&a.d!==null}).length,due=deadlines().filter(function(a){return a.c===k})[0],meta=C[k].prof+(C[k].room&&C[k].room!=='Room not listed'?' · room '+C[k].room:'');return '<section class="panel">'+row('<strong>'+esc(C[k].code)+'</strong> · '+esc(C[k].name),esc(meta),td?pill(td+' due',due&&due.d<=1?'danger':''):pill('Up to date','ok'),'data-goto="c-'+k+'"',S.idx===i&&S.nodeId==='courses')+'</section>'}).join('')+'</div>':'<p class="note">No courses returned by Hanyang HY-ON.</p>')+lmsStatusPanel()+customList(n)},
  course:function(n){var k=n.course,anns=ANNS.filter(function(a){return a.c===k}),as=ASGS.filter(function(a){return a.c===k}),ms=MATS.filter(function(m){return m.c===k}),ne=nextEvents().filter(function(e){return e.c===k})[0];
    return head(n,esc(C[k].prof)+(C[k].room&&C[k].room!=='Room not listed'?' · usual room '+esc(C[k].room):''))+'<div class="cards">'+
    '<section class="panel"><h3>Announcements</h3>'+row(pl(anns.length,'announcement'),anns.some(function(a){return a.urgent})?'One announcement is urgent':'',anns.some(function(a){return a.urgent})?pill('Urgent','danger'):'','data-goto="'+k+'-ann"')+'</section>'+
    '<section class="panel"><h3>Assignments</h3>'+row(as.filter(function(a){return !a.done}).length+' due',as.length+' in total','','data-goto="'+k+'-asg"')+'</section>'+
    '<section class="panel"><h3>Materials</h3>'+row(pl(ms.length,'file'),'','','data-goto="'+k+'-mat"')+'</section></div>'+
    '<section class="panel" style="margin-top:12px"><div class="panel-h"><h3>Next session</h3><button type="button" class="mini" data-idx="0">On the DotPad</button></div>'+(ne?evRow(ne,true):'<p class="note">No session scheduled.</p>')+'</section>'+customList(n)},
  announcements:function(n){var items=ANNS.filter(function(a){return a.c===n.course});return head(n,'One announcement at a time on the DotPad. A room change becomes a door, an arrow and the room number.')+'<section class="panel">'+(items.map(function(a,i){return row(esc(a.t),esc(a.body),(a.urgent?pill('Urgent','danger'):''),'data-idx="'+i+'"',S.idx===i)}).join('')||'<p class="note">No announcements for this course.</p>')+'</section>'+customList(n)},
  assignments:function(n){var items=ASGS.filter(function(a){return a.c===n.course});return head(n,'The deadline is shown as days left, for example D-3.')+'<section class="panel">'+(items.map(function(a,i){return row(esc(a.t),esc(a.d===null?'No due date':'Due '+a.when),a.done?pill('Submitted','ok'):pill(deadlineBadge(a.d),a.d<=1?'danger':''),'data-idx="'+i+'"',S.idx===i)}).join('')||'<p class="note">No assignments for this course.</p>')+'</section>'+customList(n)},
  materials:function(n){var items=MATS.filter(function(m){return m.c===n.course});return head(n)+'<section class="panel">'+(items.map(function(m,i){return row(esc(m.t),'Module '+m.w,pill(m.type),'data-idx="'+i+'"',S.idx===i)}).join('')||'<p class="note">No course materials available.</p>')+'</section>'+customList(n)},
  week:function(n){
    var overdue=deadlines().filter(function(a){return a.d<0});
    var overduePanel=overdue.length?'<section class="panel"><h3>Overdue assignments</h3>'+overdue.map(function(a){return row(esc(a.t),esc(C[a.c].code+' · '+a.when),pill(deadlineBadge(a.d),'danger'),'data-goto="'+a.c+'-asg"')}).join('')+'</section>':'';
    return head(n,'Classes from the HY-ON calendar and assignment due dates.')+overduePanel+'<div class="week">'+DAYS.map(function(dn,d){
      var classes=evOf(d),due=ASGS.filter(function(a){return !a.done&&assignmentWeekDay(a)===d});
      var items=classes.map(function(e){return evRow(e)}).concat(due.map(function(a){return row(esc(a.t),esc('Due '+a.when),pill(deadlineBadge(a.d),a.d<=1?'danger':''),'data-goto="'+a.c+'-asg"')}));
      return '<section class="panel day"><h3><span>'+esc(cap(dn))+'</span><button type="button" class="mini" data-idx="'+d+'">DotPad</button></h3>'+(items.join('')||'<p class="note">'+noEventsText()+'</p>')+'</section>';
    }).join('')+'</div>'+customList(n)
  },
  map:function(n){
    var bl=BUILDINGS[Math.min(S.idx,BUILDINGS.length-1)],r=routeFor(S.start,bl.id);
    var roads='<path class="m-road" d="M20 200H580M150 60V340M450 60V340"/>';
    var bs=BUILDINGS.map(function(b){return '<g data-bld="'+b.id+'" tabindex="0" role="button" aria-label="'+esc(b.name)+'"><rect class="m-b'+(b.id===bl.id?' on':'')+'" x="'+b.x*10+'" y="'+b.y*10+'" width="'+b.w*10+'" height="'+b.h*10+'" rx="4"/><text class="m-l" x="'+(b.x+b.w/2)*10+'" y="'+(b.y+b.h/2)*10+'">'+b.id+'</text></g>'}).join('');
    var route='<polyline class="m-route" points="'+r.pts.map(function(p){return p[0]*10+','+p[1]*10}).join(' ')+'"/><circle class="m-start" cx="'+r.pts[0][0]*10+'" cy="'+r.pts[0][1]*10+'" r="10"/>';
    return head(n,'Fictional layout, replace it with your own campus. The DotPad receives the same buildings, the dotted route and a filled square for the starting point.')+
    '<section class="panel"><div class="mapctl"><label for="startSel">Start</label><select id="startSel" class="sel"><option value="entry">Main entrance</option>'+BUILDINGS.map(function(b){return '<option value="'+b.id+'"'+(S.start===b.id?' selected':'')+'>'+esc(cap(b.dn))+'</option>'}).join('')+'</select></div>'+
    '<div class="mapwrap"><svg class="map" viewBox="0 0 600 400" role="img" aria-label="Campus map">'+roads+bs+route+'</svg></div>'+
    '<h3 style="margin-top:14px">Route to '+esc(bl.name)+'</h3><ol class="steps">'+r.steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol></section>'+
    '<section class="panel" style="margin-top:12px"><h3>Destinations</h3>'+BUILDINGS.map(function(b,i){return row(esc(b.name),'',i===S.idx?pill('On the DotPad','on'):'','data-idx="'+i+'"',i===S.idx)}).join('')+'</section>'+customList(n)},
  folder:function(n){return head(n,'Optional modules, kept for fun and for demonstration.')+'<section class="panel">'+(n.children||[]).filter(function(c){return !c.custom}).map(function(c,i){return row(esc(c.label),'','','data-goto="'+c.id+'"',S.idx===i)}).join('')+'</section>'+customList(n)},
  phoneNotifications:function(n){
    var current=PHONE_NOTIFICATIONS[S.idx],count=PHONE_NOTIFICATIONS.length;
    var focus=current?'<section class="panel phone-notification-focus"><div class="phone-notification-count" aria-label="Notifications in queue">'+count+'</div><p class="phone-notification-summary">'+esc(phoneNotificationSummary(current))+'</p><div class="phone-notification-meta">'+pill(phoneNotificationLabel(current))+pill(current.app)+'</div></section>':'';
    var list=count?'<section class="panel"><div class="panel-h"><h3>Recent notifications</h3></div>'+PHONE_NOTIFICATIONS.map(function(item,i){var title=item.sender||item.app,detail=item.text||item.type;return row(esc(title),esc(item.app+' · '+detail),pill(phoneNotificationLabel(item)),'data-idx="'+i+'"',S.idx===i)}).join('')+'</section>':'<p class="note">No phone notifications received yet.</p>';
    return head(n,'Notifications from your Android phone, newest first.')+'<p class="note">'+esc(PHONE_RELAY_STATUS)+'</p>'+focus+list+customList(n)
  },
  weather:function(n){
    var forecast=WEATHER_ITEMS.length?'<div class="cards">'+WEATHER_ITEMS.map(function(item){return'<section class="panel"><h3>'+esc(item.day)+'</h3><div class="big">'+esc(item.temperature)+'°C</div><p class="note">'+esc(cap(item.condition))+'</p></section>'}).join('')+'</div>':'<section class="panel"><p class="note">'+(WEATHER_STATUS.indexOf('Loading')===0?'Loading the live forecast...':esc(WEATHER_STATUS))+'</p>'+(WEATHER_STATUS.indexOf('Loading')===0?'':'<button type="button" class="btn btn--ghost" data-weather-refresh>Retry</button>')+'</section>';
    return head(n,esc(WEATHER_STATUS))+forecast+customList(n);
  },
  news:function(n){return head(n,'Sample headlines. Each headline is reduced to two pictograms, and the details are read aloud.')+'<section class="panel">'+NEWS.map(function(x,i){return row(esc(x.t),'','','data-idx="'+i+'"',S.idx===i)}).join('')+'</section>'+customList(n)},
  notes:function(n){return head(n,'Add notes with the form in the navigation panel. Each note becomes a DotPad screen.')+(customList(n)||'<p class="note">No notes yet.</p>')},
  note:function(n){return head(n)+'<section class="panel"><p>'+esc(n.text||'No details.')+'</p><button type="button" class="btn btn--danger" data-del="'+n.id+'">Delete this item</button></section>'+customList(n)}
};
function renderContent(){var n=NODES[S.nodeId];$('#content').innerHTML=(VIEWS[n.type]||VIEWS.note)(n)}
function nodeDisplayLabel(n){return n.id==='phoneNotifications'?n.label+' ('+PHONE_NOTIFICATIONS.length+')':n.label}
function spokenNodeDisplayLabel(n){return n.type==='course'?C[n.course].code+' · '+spokenCourseName(n.course):nodeDisplayLabel(n)}
function renderTree(){
  var out=[];
  (function walk(n,depth){(n.children||[]).forEach(function(c){
    var has=c.children&&c.children.length,open=!!S.expanded[c.id];
    out.push('<li role="none"><button type="button" class="node" role="treeitem" data-node="'+c.id+'" aria-level="'+(depth+1)+'" aria-current="'+(c.id===S.nodeId)+'"'+(has?' aria-expanded="'+open+'"':'')+' style="padding-left:'+(8+depth*18)+'px"><span class="chev'+(has?'':' chev--none')+'" aria-hidden="true"></span><span>'+esc(nodeDisplayLabel(c))+'</span>'+(c.custom?'<span class="tag">added</span>':'')+'</button></li>');
    if(has&&open)walk(c,depth+1);
  })})(TREE,0);
  $('#tree').innerHTML=out.join('');
  $('#addTarget').textContent='Add to: '+NODES[S.nodeId].label;
}
function renderAll(speakNow){renderTree();renderContent();renderPad(speakNow)}
function go(id,idx,speakNow){S.menuNodeId=null;S.nodeId=id;S.idx=idx||0;var n=NODES[id];while(n&&n.parent){S.expanded[n.parent.id]=1;n=n.parent}renderAll(speakNow===undefined?S.mode!=='tactile':speakNow)}
function toggleMenu(){
  stopSpeak();
  if(S.menuNodeId){S.menuNodeId=null;renderPad(S.mode!=='tactile');return}
  S.menuNodeId='root';S.menuOffset=0;renderPad(S.mode!=='tactile');
}
function selectMenuEntry(slot){
  if(!S.menuNodeId)return;
  var entry=menuEntries()[S.menuOffset+slot];
  if(!entry)return;
  if(entry.kind==='back'){
    var current=S.menuNodeId;
    S.menuNodeId=current==='feedback'?'root':NODES[current].parent.id;
    var parentEntries=menuEntries(),childId=current==='feedback'?'feedback':current;
    var at=parentEntries.findIndex(function(x){return current==='feedback'?x.kind==='feedback':x.kind==='node'&&x.node.id===childId});
    S.menuOffset=Math.floor(Math.max(at,0)/4)*4;renderPad(S.mode!=='tactile');return;
  }
  if(entry.kind==='feedback'){S.menuNodeId='feedback';S.menuOffset=0;renderPad(S.mode!=='tactile');return}
  if(entry.kind==='mode'){
    S.mode=entry.value;document.querySelector('input[name=mode][value="'+S.mode+'"]').checked=true;
    stopSpeak();S.menuNodeId=null;renderAll(S.mode!=='tactile');return;
  }
  if(entry.kind==='view'){go(entry.node.id,0);return}
  if(entry.node.children&&entry.node.children.length){S.menuNodeId=entry.node.id;S.menuOffset=0;renderPad(S.mode!=='tactile');return}
  go(entry.node.id,0);
}

/* ---------- Events ---------- */
$('#tree').addEventListener('click',function(e){
  var t=e.target.closest('[data-node]');if(!t)return;var id=t.dataset.node,n=NODES[id];
  if(n.children&&n.children.length){if(S.nodeId===id)S.expanded[id]=S.expanded[id]?0:1;else S.expanded[id]=1}
  go(id,0);
});
$('#content').addEventListener('click',function(e){
  var t=e.target.closest('[data-weather-refresh],[data-lms-sync],[data-goto],[data-idx],[data-route],[data-del],[data-bld]');if(!t)return;
  if(t.hasAttribute('data-weather-refresh')){loadWeather();return}
  if(t.hasAttribute('data-lms-sync')){loadHanyangLms();return}
  if(t.dataset.del){var n=NODES[t.dataset.del],p=n.parent;p.children=p.children.filter(function(c){return c.id!==n.id});delete NODES[n.id];saveCustom();go(p.id,0,false);return}
  if(t.dataset.route||t.dataset.bld){var id=t.dataset.route||t.dataset.bld;go('map',BUILDINGS.map(function(b){return b.id}).indexOf(id));return}
  if(t.dataset.goto){go(t.dataset.goto,0);return}
  if(t.dataset.idx!==undefined){S.idx=+t.dataset.idx;renderContent();renderPad(S.mode!=='tactile')}
});
$('#content').addEventListener('keydown',function(e){var t=e.target.closest('[data-bld]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go('map',BUILDINGS.map(function(b){return b.id}).indexOf(t.dataset.bld))}});
$('#content').addEventListener('change',function(e){if(e.target.id==='startSel'){S.start=e.target.value;renderContent();renderPad(false)}});
function loadHanyangLms(){
  if(LMS_SYNCING)return;
  LMS_SYNCING=true;LMS_STATUS='Synchronizing with Hanyang HY-ON...';renderAll(false);
  fetch(PHONE_RELAY_URL+'/lms/data',{signal:AbortSignal.timeout(30000)})
    .then(function(response){return response.json().then(function(data){if(!response.ok)throw new Error(data.error||('HTTP '+response.status));return data})})
    .then(function(data){
      if(!data||!Array.isArray(data.courses)||!Array.isArray(data.assignments)||!Array.isArray(data.announcements)||!Array.isArray(data.materials)||!Array.isArray(data.events)||!data.now)throw new Error('Invalid Hanyang LMS response');
      C={};
      data.courses.forEach(function(course){
        var rawCode=String(course.code||course.key),name=String(course.name||'Untitled course'),parts=rawCode.match(/^([^_]+)_(.+)$/);
        if(parts){if(name===rawCode||name.indexOf(parts[1]+'_')===0)name=parts[2];rawCode=parts[1].replace(/^\d{6}(?=HY)/,'')}
        C[String(course.key)]={code:rawCode,name:name,prof:course.prof,room:course.room};
      });
      EVENTS=data.events;ASGS=data.assignments;ANNS=data.announcements;MATS=data.materials;NOW=data.now;
      rebuildCourseTree();
      if(!NODES[S.nodeId]){S.nodeId='dash';S.idx=0}
      LMS_STATUS='Hanyang HY-ON connected · '+data.courses.length+' course'+(data.courses.length===1?'':'s')+' synchronized';
    })
    .catch(function(error){
      console.error('Could not sync Hanyang HY-ON:',error);
      LMS_STATUS='Hanyang HY-ON unavailable: '+(error&&error.message?error.message:'request failed');
    })
    .then(function(){LMS_SYNCING=false;renderAll(false)});
}
var MENU_HOLD_MS=3000,categoryHoldTimer=null,categoryHoldTriggered=false;
function clearCategoryHold(){if(categoryHoldTimer!==null){window.clearTimeout(categoryHoldTimer);categoryHoldTimer=null}}
document.querySelectorAll('.cat').forEach(function(button,index){
  button.addEventListener('pointerdown',function(e){
    if(e.button!==0)return;
    clearCategoryHold();categoryHoldTriggered=false;
    categoryHoldTimer=window.setTimeout(function(){categoryHoldTimer=null;categoryHoldTriggered=true;toggleMenu()},MENU_HOLD_MS);
  });
  button.addEventListener('contextmenu',function(e){e.preventDefault()});
  button.addEventListener('click',function(){
    if(categoryHoldTriggered){categoryHoldTriggered=false;return}
    if(S.menuNodeId){selectMenuEntry(index);return}
    go(button.dataset.cat,0);
  });
});
document.addEventListener('pointerup',clearCategoryHold);
document.addEventListener('pointercancel',function(){clearCategoryHold();categoryHoldTriggered=false});
function step(d){if(S.menuNodeId){var entries=menuEntries(),pages=Math.ceil(entries.length/4);S.menuOffset=((Math.floor(S.menuOffset/4)+d+pages)%pages)*4;renderPad(S.mode!=='tactile');return}S.idx=(S.idx+d+S.count)%S.count;renderContent();renderPad(S.mode!=='tactile')}
$('#prev').addEventListener('click',function(){step(-1)});
$('#next').addEventListener('click',function(){step(1)});
document.querySelectorAll('input[name=mode]').forEach(function(r){r.addEventListener('change',function(){S.mode=r.value;stopSpeak();renderPad(S.mode!=='tactile')})});
document.addEventListener('keydown',function(e){
  var tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  if(e.key==='Escape'&&S.menuNodeId){toggleMenu();return}
  if(e.key.toLowerCase()==='m'){toggleMenu();return}
  var m={'1':'dash','2':'courses','3':'week','4':'map'};
  if(m[e.key])go(m[e.key],0);else if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1);
});
$('#addForm').addEventListener('submit',function(e){
  e.preventDefault();var name=$('#addName').value.trim();if(!name)return;
  var p=NODES[S.nodeId],id='u'+Date.now().toString(36),node={id:id,label:name,text:$('#addText').value.trim(),type:'note',custom:true,parent:p};
  (p.children=p.children||[]).push(node);NODES[id]=node;S.expanded[p.id]=1;saveCustom();
  $('#addName').value='';$('#addText').value='';go(id,0);
});

/* ---------- Bluetooth (Web Bluetooth) ----------
   La page (Chrome/Edge) se connecte au DotPad simule de BlueS sur l'iPad
   et lui ecrit chaque ecran. */
var ble={dev:null,chr:null,q:Promise.resolve()},bleButton={index:-1,timer:null,longPress:false};
var bleShowAll=false;
function bleMsg(t){$('#bleMsg').textContent=t}
function setConn(t,k){var p=$('#connPill');p.textContent=t;p.className='pill'+(k?' pill--'+k:'')}
function clearBleButton(){
  if(bleButton.timer!==null)clearTimeout(bleButton.timer);
  bleButton.index=-1;bleButton.timer=null;bleButton.longPress=false;
}
function activateMiddleButton(index){
  if(S.menuNodeId)selectMenuEntry(index);
  else go(['dash','courses','week','map'][index],0);
}
function parseUuid(v){v=(v||'').trim();if(!v)return null;if(/^0x[0-9a-f]+$/i.test(v))return Number(v);if(/^[0-9a-f]{4}$/i.test(v))return parseInt(v,16);return v.toLowerCase()}
/* Une liste de messages : chacun est ecrit en une fois (une ligne entiere cote BlueS). */
function encodeDotPadPacket(lineId,mode,cells){
  var length=6+cells.length,packet=new Uint8Array(4+length),checksum=0xa5;
  packet[0]=0xaa;packet[1]=0x55;packet[2]=(length>>8)&255;packet[3]=length&255;
  packet[4]=lineId;packet[5]=0x02;packet[6]=0x00;packet[7]=mode;packet[8]=0;
  packet.set(cells,9);
  for(var i=4;i<9+cells.length;i++)checksum^=packet[i];
  packet[9+cells.length]=checksum;
  return packet;
}
function encodeDotPadFrame(b){
  var packets=[encodeDotPadPacket(0,0x80,new Uint8Array(20))],pins=[[1,8],[2,16],[4,32],[64,128]];
  for(var row=0;row<10;row++){
    var cells=new Uint8Array(30);
    for(var col=0;col<30;col++){
      var mask=0;
      for(var dy=0;dy<4;dy++)for(var dx=0;dx<2;dx++){
        if(b.d[(row*4+dy)*W+col*2+dx])mask|=pins[dy][dx];
      }
      cells[col]=(mask&0x07)|((mask&0x38)<<1)|((mask&0x40)>>3)|(mask&0x80);
    }
    packets.push(encodeDotPadPacket(row+1,0x00,cells));
  }
  return packets;
}
function encodeFrame(b){
  var f=$('#fmt').value,enc=new TextEncoder();
  if(f==='dotpad')return encodeDotPadFrame(b);
  if(f==='text')return [enc.encode((S.title||'')+' | '+(S.speech||'')+'\n')];
  if(f==='bits'){var out=new Uint8Array(Math.ceil(W*H/8));for(var i=0;i<W*H;i++)if(b.d[i])out[i>>3]|=0x80>>(i&7);return [out]}
  var msgs=[enc.encode('== '+(S.title||'')+' ==\n')];
  for(var y=0;y<H;y++){var s='';for(var x=0;x<W;x++)s+=b.d[y*W+x]?'#':'.';msgs.push(enc.encode(s+'\n'))}
  msgs.push(enc.encode('\n'));
  return msgs;
}
function sendFrame(b){
  if(!ble.chr)return Promise.resolve(false);var dotpad=$('#fmt').value==='dotpad',msgs=encodeFrame(b),c=ble.chr,p=c.properties||{};
  var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  async function put(part,resp){
    if(resp)await c.writeValueWithResponse(part);
    else if(c.writeValueWithoutResponse)await c.writeValueWithoutResponse(part);
    else await c.writeValue(part);
  }
  var job=ble.q.then(async function(){
    var resp=!!(p.write&&c.writeValueWithResponse);
    for(var m=0;m<msgs.length;m++){
      var data=msgs[m];
      if(ble.chr!==c)return false;
      if(dotpad){
        await put(data,resp);
        await wait(20);
      }else{
        for(var i=0;i<data.length;i+=20){
          if(ble.chr!==c)return false;
          await put(data.slice(i,i+20),resp);
          await wait(15);
        }
      }
    }
    return true;
  });
  ble.q=job.catch(function(err){bleMsg('Send failed: '+(err&&err.message?err.message:err));return false});
  return ble.q;
}
function propList(x){var p=x.properties,o=[];['read','write','writeWithoutResponse','notify','indicate'].forEach(function(k){if(p[k])o.push(k)});return o.join('+')||'none'}
function handleDotPadInput(value){
  var bytes=new Uint8Array(value.buffer,value.byteOffset,value.byteLength),direction=0;
  if(bytes.length>=9&&bytes[0]===0xaa&&bytes[1]===0x55&&bytes[5]===0x03&&bytes[6]===0x32&&bytes[7]===0x00){
    var buttonIndex={128:0,64:1,32:2,16:3}[bytes[8]];
    if(buttonIndex!==undefined){
      if(bleButton.index!==buttonIndex){
        clearBleButton();bleButton.index=buttonIndex;
        bleButton.timer=setTimeout(function(){
          if(bleButton.index!==buttonIndex)return;
          bleButton.longPress=true;bleButton.timer=null;toggleMenu();
        },MENU_HOLD_MS);
      }
      return true;
    }
    if(bytes[8]===0&&bleButton.index!==-1){
      var released=bleButton.index,longPress=bleButton.longPress;
      clearBleButton();
      if(!longPress)activateMiddleButton(released);
      return true;
    }
  }
  if(bytes.length>=10&&bytes[0]===0xaa&&bytes[1]===0x55&&bytes[5]===0x03&&bytes[6]===0x12&&bytes[7]===0x00){
    var code=bytes[9]&0x0f;
    if(code===4)direction=-1;
    else if(code===2)direction=1;
  }else if(bytes.length===1){
    if(bytes[0]===0x02||bytes[0]===0x21)direction=-1;
    else if(bytes[0]===0x01||bytes[0]===0x20)direction=1;
  }
  if(!direction)return false;
  step(direction);
  return true;
}
$('#svc').value='49535343-fe7d-4ae5-8fa9-9fafd205e455';$('#chr').value='49535343-1e4d-4bd9-ba61-23c647249616';
try{var sv0=localStorage.getItem('ti-svc2'),ch0=localStorage.getItem('ti-chr2');if(sv0)$('#svc').value=sv0;if(ch0)$('#chr').value=ch0}catch(e){}
$('#bleConnect').addEventListener('click',async function(){
  if(!navigator.bluetooth){bleMsg('Web Bluetooth is not available in this browser. Use Chrome or Edge, on https or localhost.');return}
  var sv=parseUuid($('#svc').value),ch=parseUuid($('#chr').value);
  try{localStorage.setItem('ti-svc2',$('#svc').value);localStorage.setItem('ti-chr2',$('#chr').value)}catch(e){}
  try{
    var opt=sv?{optionalServices:[sv]}:{};
    var req=bleShowAll?Object.assign({acceptAllDevices:true},opt):Object.assign({filters:[{namePrefix:'DotPad'}].concat(sv?[{services:[sv]}]:[])},opt);
    var dev=await navigator.bluetooth.requestDevice(req);
    bleShowAll=false;
    dev.addEventListener('gattserverdisconnected',function(){clearBleButton();ble.chr=null;setConn('Disconnected','warn');bleMsg('The device disconnected.')});
    bleMsg('Connecting to '+(dev.name||dev.id)+'...');
    var srv=await dev.gatt.connect();ble.dev=dev;
    if(sv&&ch){
      var svc;
      try{svc=await srv.getPrimaryService(sv)}
      catch(e){setConn('Connected · wrong service','warn');bleMsg('Connected to '+(dev.name||'this device')+', but it has no service '+$('#svc').value+'. This may not be the BlueS DotPad: disconnect and pick another entry in the list.');return}
      var c,note='',all=await svc.getCharacteristics();
      try{c=await svc.getCharacteristic(ch)}
      catch(e){
        var w=all.filter(function(x){return x.properties.write||x.properties.writeWithoutResponse})[0];
        if(!w){setConn('Connected · no write','warn');bleMsg('Service found, but no writable characteristic. Characteristics: '+all.map(function(x){return x.uuid+' ['+propList(x)+']'}).join(' ; '));return}
        c=w;note=' Characteristic '+$('#chr').value+' not found, using '+w.uuid+'.';
      }
      var canW=function(x){return x.properties.write||x.properties.writeWithoutResponse};
      if(!canW(c)){
        var alt=all.filter(canW)[0];
        if(!alt){setConn('Connected · read only','warn');bleMsg('This characteristic does not accept writes ['+propList(c)+']. Characteristics of the service: '+all.map(function(x){return x.uuid+' ['+propList(x)+']'}).join(' ; '));return}
        c=alt;note=' The characteristic you gave does not accept writes, so I am using '+alt.uuid+'.';
      }
      var reply=all.filter(function(x){return x.properties.notify||x.properties.indicate})[0],replyNote='';
      if(reply){
        try{
          reply.addEventListener('characteristicvaluechanged',function(e){
            var value=e.target.value,bytes=[];
            if(handleDotPadInput(value)){bleMsg('DotPad navigation input received.');return}
            for(var i=0;i<value.byteLength;i++)bytes.push(value.getUint8(i).toString(16).padStart(2,'0'));
            bleMsg('BlueS reply on '+reply.uuid+': '+bytes.join(' '));
          });
          await reply.startNotifications();
          replyNote=' Listening for replies on '+reply.uuid+' ['+propList(reply)+'].';
        }catch(err){replyNote=' Could not enable replies on '+reply.uuid+': '+(err&&err.message?err.message:err)+'.'}
      }else replyNote=' No notify/indicate characteristic found.';
      ble.chr=c;setConn('Connected · '+(dev.name||'device'),'ok');
      bleMsg('Connected. Writing to '+c.uuid+' ['+propList(c)+'].'+replyNote+note);sendFrame(S.bmp);
    }
    else{setConn('Connected · '+(dev.name||'device'),'warn');bleMsg('Connected, but without a service and a characteristic UUID nothing can be written. Fill them in, then reconnect.')}
  }catch(err){
    var n=err&&err.name;
    if(n==='NotFoundError'){bleShowAll=true;bleMsg('No DotPad found or nothing chosen. Check that BlueS is advertising (DotPad_320) and nearby, then click Connect again: the next list shows ALL nearby Bluetooth devices.')}
    else if(n==='SecurityError'||n==='NotAllowedError')bleMsg('Bluetooth is blocked in this window. Open the page itself, over https or localhost, in a compatible browser.');
    else bleMsg('Connection failed: '+(err&&err.name?err.name+': ':'')+(err&&err.message?err.message:err));
  }
});
$('#bleSend').addEventListener('click',function(){if(!ble.chr){bleMsg('No write connection. Connect the device first.');return}sendFrame(S.bmp).then(function(sent){if(sent)bleMsg('Screen sent.')})});
$('#bleOff').addEventListener('click',function(){clearBleButton();try{if(ble.dev&&ble.dev.gatt.connected)ble.dev.gatt.disconnect()}catch(e){}ble.chr=null;setConn('Simulator','');bleMsg('Disconnected.')});

function normalizePhoneNotification(value){
  if(!value||typeof value!=='object'||['message','call','alert'].indexOf(value.type)===-1)return null;
  var id=String(value.id||'').slice(0,120);
  if(!id)return null;
  var receivedAt=String(value.receivedAt||new Date().toISOString());
  if(!isFinite(Date.parse(receivedAt)))receivedAt=new Date().toISOString();
  return{id:id,type:value.type,app:String(value.app||'Unknown').slice(0,60),sender:String(value.sender||'').slice(0,80),text:String(value.text||'').slice(0,200),receivedAt:receivedAt};
}
function sortPhoneNotifications(items){
  items.sort(function(a,b){return Date.parse(b.receivedAt)-Date.parse(a.receivedAt)});
  return items.slice(0,PHONE_NOTIFICATION_LIMIT);
}
function showPhoneNotification(item,interrupt){
  var previous=PHONE_NOTIFICATIONS.filter(function(n){return n.id!==item.id});
  previous.unshift(item);PHONE_NOTIFICATIONS=sortPhoneNotifications(previous);
  PHONE_RELAY_STATUS='Phone relay live · '+PHONE_NOTIFICATIONS.length+' notification'+(PHONE_NOTIFICATIONS.length===1?'':'s');
  renderTree();
  if(interrupt)go('phoneNotifications',0,false);
  else if(S.nodeId==='phoneNotifications'){S.idx=0;renderAll(false)}
}
function connectPhoneNotificationRelay(){
  fetch(PHONE_RELAY_URL+'/notifications',{signal:AbortSignal.timeout(2500)})
    .then(function(response){if(!response.ok)throw new Error('HTTP '+response.status);return response.json()})
    .then(function(items){
      if(!Array.isArray(items))throw new Error('Invalid notification list');
      var merged=items.map(normalizePhoneNotification).filter(Boolean),ids={};
      merged.forEach(function(n){ids[n.id]=true});
      PHONE_NOTIFICATIONS.forEach(function(n){if(!ids[n.id])merged.push(n)});
      PHONE_NOTIFICATIONS=sortPhoneNotifications(merged);
      PHONE_RELAY_STATUS='Phone relay connected · '+PHONE_NOTIFICATIONS.length+' notification'+(PHONE_NOTIFICATIONS.length===1?'':'s');
      renderTree();
      if(S.nodeId==='phoneNotifications'){S.idx=0;renderAll(false)}
    })
    .catch(function(error){
      PHONE_RELAY_STATUS='Phone relay unavailable: '+(error&&error.message?error.message:'connection failed');
      renderTree();
      if(S.nodeId==='phoneNotifications')renderContent();
    });
  var stream=new EventSource(PHONE_RELAY_URL+'/events');
  stream.onopen=function(){
    PHONE_RELAY_STATUS='Phone relay live · '+PHONE_NOTIFICATIONS.length+' notification'+(PHONE_NOTIFICATIONS.length===1?'':'s');
    renderTree();
    if(S.nodeId==='phoneNotifications')renderContent();
  };
  stream.onmessage=function(event){
    try{
      var item=normalizePhoneNotification(JSON.parse(event.data));
      if(!item){PHONE_RELAY_STATUS='Phone relay sent an invalid notification';if(S.nodeId==='phoneNotifications')renderContent();return}
      showPhoneNotification(item,true);
    }catch(error){
      console.error('Could not read phone notification:',error);
      PHONE_RELAY_STATUS='Phone relay sent unreadable data';
      if(S.nodeId==='phoneNotifications')renderContent();
    }
  };
  stream.onerror=function(){
    PHONE_RELAY_STATUS='Phone relay disconnected; reconnecting';
    renderTree();
    if(S.nodeId==='phoneNotifications')renderContent();
  };
}

renderAll(false);
loadHanyangLms();
loadWeather();
connectPhoneNotificationRelay();
})();