'use strict';
const $=id=>document.getElementById(id);
const walls=['Передняя','Правая','Задняя','Левая'];
const title=type=>type==='door'?'Дверь':'Окно';
const fmt=(n,d=3)=>n.toLocaleString('ru-RU',{maximumFractionDigits:d});
function element(tag,parent,text) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  parent.append(node);
  return node;
}
function prepare(input) {
  input.inputMode='decimal';
  input.setAttribute('aria-describedby','error');
}
document.querySelectorAll('input:not([type])').forEach(prepare);
function groups(){return Array.from($('holes').children)}
function numberGroups(){
  groups().forEach((group,i)=>{
    const label=title(group.dataset.type)+' № '+(i+1);
    group.querySelector('legend').textContent=label;
    group.querySelector('button').setAttribute('aria-label','Удалить проём № '+(i+1));
    group.querySelectorAll('[name]').forEach(n=>n.id=i+'-'+n.name);
  });
  $('guide').hidden=!groups().length;
}
function add(type,initial=false) {
  const group=element('fieldset',$('holes'));
  group.dataset.type=type;
  element('legend',group);
  const select=element('select',element('label',group,'Стена'));
  select.name='wall';
  walls.forEach((name,i)=>select.add(new Option(name,String(i))));
  select.value=String(groups().length-1 & 3);
  const grid=element('div',group);
  grid.className='grid';
  function field(key,label,value){
    const input=element('input',element('label',grid,label+', м'));
    input.name=key;
    input.value=value;
    prepare(input);
  }
  const door=type==='door';
  field('width','Ширина',door?'0,5':'0,3');
  field('height','Высота',door?'0,6':'0,2');
  field('x','Отступ',initial?'0,83':'0');
  if(!door) field('y','От пола','0,2');
  element('button',group,'Удалить').onclick=()=>{
    group.remove();
    numberGroups();
    update();
    $(type).focus();
  };
  numberGroups();
  if(!initial){update();select.focus()}
}
function svg(parent,height,description){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('viewBox','0 0 300 '+height);
  node.setAttribute('role','img');
  node.setAttribute('aria-label',description);
  parent.append(node);
  return (tag,attrs,text)=>{
    const part=document.createElementNS(node.namespaceURI,tag);
    for(const [key,value] of Object.entries(attrs)) part.setAttribute(key,value);
    if(text) part.textContent=text;
    node.append(part);
  };
}
function draw({L,W,a,b,H,t,cuts}){
  const panel=$('scheme');
  panel.replaceChildren();
  const description='Снаружи '+meters(L)+' × '+meters(W)+' м. Внутри '+meters(a)+' × '+meters(b)+' м. Высота '+meters(H)+' м. Стены '+t+' мм.';
  const plot=svg(panel,222,description);
  const k=Math.min(232/L,150/W), x=150-L*k/2,y=111-W*k/2,d=t*k;
  const ice='#90cbe1', ink='#123e59';
  const label=(x,y,text,angle=0)=>plot('text',{x,y,fill:ink,'text-anchor':'middle','font-size':15,transform:'rotate('+angle+' '+x+' '+y+')'},text);
  plot('rect',{x,y,width:L*k,height:W*k,fill:ice,stroke:ink});
  plot('rect',{x:x+d,y:y+d,width:a*k,height:b*k,fill:'white',stroke:ink});
  label(150,24,meters(L)+' м');
  label(19,111,meters(W)+' м',-90);
  label(150,211,'Передняя стена');
  const color=c=>c.type==='door'?'#9b410d':'#095f81';
  for(const c of cuts){
    const along=c.wall%2===0;
    plot('rect',{x:along?x+d+c.X*k:c.wall===1?x+L*k-d:x,
      y:along?c.wall===0?y+W*k-d:y:y+d+c.X*k,
      width:along?c.u*k:d,height:along?d:c.u*k,fill:color(c),stroke:'white','stroke-width':0.6});
  }
  element('div',panel,description);
  walls.forEach((name,i)=>{
    const list=cuts.filter(c=>c.wall===i);
    if(!list.length) return;
    const span=i%2?b:a;
    const s=Math.min(276/span,135/H),left=150-span*s/2;
    const caption=name+ ' стена · между углами '+meters(span)+' м';
    element('p',panel,caption);
    const view=svg(panel,H*s+24,caption);
    view('rect',{x:left,y:12,width:span*s,height:H*s,fill:ice,stroke:ink});
    list.forEach(c=>{
      view('rect',{x:left+c.X*s,y:12+(H-c.Y-c.v)*s,width:c.u*s,height:c.v*s,fill:color(c)});
      element('div',panel,title(c.type)+' № '+(cuts.indexOf(c)+1)+' · '+meters(c.u)+' × '+meters(c.v)+' м · отступ '+meters(c.X)+' м · от пола '+meters(c.Y)+' м');
    });
  });
}
let summary='';
function update(){
  $('status').textContent='';
  document.querySelector('.hint')?.remove();
  $('error').textContent='';
  document.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  const holes=groups().map(group=>{
    const row={type:group.dataset.type};
    group.querySelectorAll('[name]').forEach(n=>row[n.name]=n.value);
    row.wall=Number(row.wall);
    return row;
  });
  const selected=name=>document.querySelector('input[name="'+name+'"]:checked').value;
  let m;
  try {
    m=calculate({l:$('l').value,w:$('w').value,h:$('h').value,r:$('r').value,
      mode:selected('mode'),t:Number(selected('t')),holes});
  } catch(e) {
    $('result').hidden=true;
    $('more').hidden=true;scene(null);
    summary='';
    const field=$(e.field);
    if(!field) throw e;
    field.setAttribute('aria-invalid','true');
    const prefix=field.closest('#holes fieldset')?.querySelector('legend').textContent;
    const message=(prefix?prefix+'. ':'')+field.labels[0].firstChild.textContent+'. '+e.message.replace('240 мм','0,24 м').replace('480 мм','0,48 м');
    if(field.closest('details')) $('options').open=true;
    $('error').textContent=message;
    element('button',$('error'),'Перейти к полю').onclick=()=>field.focus();
    return;
  }
  $('result').hidden=false;
  $('more').hidden=false;render(m);
  const dl=document.querySelector('dl');
  dl.replaceChildren();
  function line(label,value){
    const row=element('div',dl);
    element('dt',row,label);
    element('dd',row,value);
  }
  const raw=m.volume/brick;
  const digits=Math.abs(raw-Math.round(raw))<0.0005 ? 7 : 3;
  line('По объёму', (m.volume%brick?'≈ ':'')+fmt(raw,digits)+' шт.');
  line('Целых без запаса',fmt(m.base)+' шт.');
  line('Запас '+meters(m.rate)+' %','+'+fmt(m.count-m.base)+' шт.');
  line('Полезная площадь',fmt(m.a*m.b/1e6,6)+' м²');
  line('Площадь проёмов',fmt(m.area/1e6,6)+' м²');
  line('Объём кладки',fmt(m.volume/1e9,9)+' м³');
  draw(m);
  summary=['Снежные кирпичи', $('result').innerText,dl.innerText,$('scheme').innerText,document.querySelector('.warning').textContent].join('\n');
}
$('editor').addEventListener('input',update);
$('door').onclick=()=>add('door');
$('window').onclick=()=>add('window');
$('copy').onclick=async()=>{
  const text=summary;
  try {await navigator.clipboard.writeText(text);if(text===summary) $('status').textContent='Расчёт скопирован.'}
  catch {if(text===summary) $('status').textContent='Скопируйте текст вручную.\n'+text}
};
function scene(m){
 const root=$('landscape');
 root.replaceChildren();
 const draw=svg(root,174,'Крепость');
 const poly=(p,fill,stroke='none')=>draw('polygon',{points:p.map(a=>a.join(',')).join(' '),fill,stroke,'stroke-linejoin':'round'});
 const line=(a,b,stroke='#80b7d4',width=.8)=>draw('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke,'stroke-width':width});
 const dot=(cx,cy,r,fill='white')=>draw('circle',{cx,cy,r,fill});
 for(let i=0;i<32;i++)dot((i*47+12)%298,9+i*i*17%99,1+i%3*.5);
 dot(242,35,18,'#ffc959');
 draw('path',{d:'M0 95Q66 54 145 100T300 70V174H0Z',fill:'#bae4f6'});
 draw('path',{d:'M0 95Q82 117 190 93T300 97V174H0Z',fill:'white'});
 for(const [x,y,s] of [[18,108,.6],[43,110,.94],[267,106,.8],[287,110,.5]]){
  line([x,y],[x,y-16],'#225574',3);
  for(let j=0;j<3;j++){
   const Y=y-(8+j*17)*s,r=(22-j*4)*s;
   poly([[x-r,Y],[x,Y-37*s],[x+r,Y]],j?'#328697':'#216079');
   poly([[x-r*.69,Y-11*s],[x,Y-37*s],[x+r*.68,Y-11*s],[x+2,Y-15*s],[x-4,Y-9*s]],'white');
  }
 }
 if(!m)return;
 const {L,W,H,t,cuts}=m;
 const scale=Math.min(195/(L+W*.68),98/(H+L*.16+W*.36));
 const P=(x,y,z)=>[149+(x+.68*y-(L+.68*W)/2)*scale,150+((x-L)*.16-y*.36-z)*scale];
 draw('ellipse',{cx:151,cy:138,rx:109,ry:16,fill:'#d9effd'});
 const [fx,fy]=P(0,W,H);
 line([fx,fy],[fx,fy-41],'#174262',2);
 poly([[fx+1,fy-41],[fx+33,fy-34],[fx+1,fy-26]],'#ed5527');
 dot(fx,fy-42,2.5,'#174262');
 function wall(side,x,y,u,v,color){
  const length=u+v;
  const at=(i,z)=>P(x+(u?i:0),y+(v?i:0),z);
  const rect=(a,b,c,d)=>[at(a,c),at(b,c),at(b,d),at(a,d)];
  poly(rect(0,length,0,H),color,'#679cba');
  const rows=Math.min(10,Math.ceil(H/120)),cols=Math.min(16,Math.ceil(length/240));
  for(let i=0;i<rows;i++){
   const z=H*i/rows;
   if(i)line(at(0,z),at(length,z));
   for(let j=i%2 ? .5 : 1;j<cols;j++)line(at(length*j/cols,z),at(length*j/cols,H*(i+1)/rows));
  }
  for(const c of cuts.filter(c=>c.wall===side))poly(rect(c.X+t,c.X+t+c.u,c.Y,c.Y+c.v),'#245276','white');
  const a=u||t,b=v||t;
  poly([P(x,y,H),P(x+a,y,H),P(x+a,y+b,H),P(x,y+b,H)],'white','#689cb9');
 }
 wall(2,0,W-t,L,0,'#c4e5f7');
 wall(3,0,0,0,W,'#e2f4ff');
 wall(1,L-t,0,0,W,'#aed6f0');
 wall(0,0,0,L,0,'#e5f6ff');
 for(const [x,y,r] of [[41,132,8],[52,137,6],[247,147,9],[234,151,6],[259,150,5]]){
  dot(x,y,r,'#b4dbf0');dot(x-1,y-2,r*.8);
 }
}
function render(m){
 const n=m.count;
 const form=n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2;
 $('intro').textContent=form===1?'Вам понадобятся':'Вам понадобится';
 $('count').textContent=fmt(n);
 $('noun').textContent=['снежный кирпич','снежных кирпича','снежных кирпичей'][form];
 $('fun').textContent='В один ряд это '+fmt(n*24/100)+' м';
 scene(m);
}
document.querySelectorAll('[data-for]').forEach(btn=>{
 btn.onclick=()=>{
  const key=btn.dataset.for,field=$(key);
  const old=Number(field.value.replace(',','.'));
  const step=key==='h'?100:500;
  const min=key==='h'?100:document.querySelector('[value="out"]').checked?500:100;
  field.value=meters(Math.min(100000,Math.max(min,(Number.isFinite(old)?Math.round(old*1000):0)+Number(btn.dataset.sign)*step)));
  update();
 };
});
numberGroups();
update();
