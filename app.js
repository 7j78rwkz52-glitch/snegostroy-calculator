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
    document.querySelectorAll('.jump').forEach(el=>el.hidden=true);
    summary='';
    const field=$(e.field);
    if(!field) throw e;
    field.setAttribute('aria-invalid','true');
    const prefix=field.closest('#holes fieldset')?.querySelector('legend').textContent;
    const message=(prefix?prefix+'. ':'')+field.labels[0].firstChild.textContent+'. '+e.message;
    element('span',field.parentNode,' '+e.message).className='hint';
    $('error').textContent=message;
    element('button',$('error'),'Перейти к полю').onclick=()=>field.focus();
    return;
  }
  $('result').hidden=false;
  document.querySelectorAll('.jump').forEach(el=>el.hidden=false);
  $('count').textContent=fmt(m.count)+' шт.';
  $('quick').textContent='С запасом '+$('count').textContent+' ↓';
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
  summary=['Снежные кирпичи', $('summary').innerText,$('scheme').innerText,document.querySelector('.warning').textContent].join('\n');
}
$('editor').addEventListener('input',update);
$('door').onclick=()=>add('door');
$('window').onclick=()=>add('window');
$('copy').onclick=async()=>{
  const text=summary;
  try {await navigator.clipboard.writeText(text);if(text===summary) $('status').textContent='Расчёт скопирован.'}
  catch {if(text===summary) $('status').textContent='Скопируйте текст вручную.\n'+text}
};
add('door',true);
update();
