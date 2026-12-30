'use strict';
const brick = 120 * 120 * 240;
function fail(field, message) {
  throw Object.assign(new Error(message), {field});
}
function parseValue(text, field, zero = false) {
  const s = String(text).trim().replace(',', '.');
  if (!/^(?:\d+|\d*\.\d{1,3})$/.test(s))
    fail(field, 'Введите число с точностью до трёх знаков после запятой.');
  const [whole, fraction = ''] = s.split('.');
  const n = Number(whole) * 1000 + Number(fraction.padEnd(3,'0'));
  if (n > 100000 || (!zero && !n))
    fail(field, zero ? 'Допустимо от 0 до 100.' : 'Укажите размер от 0,001 до 100 м.');
  return n;
}
function calculate({l,w,h,r,t,mode,holes=[]}) {
  if (![120,240].includes(t) || !['in','out'].includes(mode)) throw Error('Проверьте параметры.');
  const extra = mode === 'in' ? 2*t : 0;
  const L = parseValue(l,'l') + extra, W = parseValue(w,'w') + extra;
  const a = L-2*t, b = W-2*t;
  for (const [field,n] of [['l',a],['w',b]]) {
    if (n<=0) fail(field,'Наружный размер должен превышать '+2*t+' мм.');
    if (n+2*t>100000) fail(field,'Наружный размер не должен превышать 100 м.');
  }
  const H = parseValue(h,'h'), rate = parseValue(r,'r',true);
  const cuts = [];
  let area = 0;
  holes.forEach(({wall,x,y,width,height,type},i)=>{
    const get = (k,v,z=false)=>parseValue(v,i+'-'+k,z);
    if (![0,1,2,3].includes(wall)) fail(i+'-wall','Выберите стену.');
    const X=get('x',x,true), Y=type==='door'?0:get('y',y,true);
    const u=get('width',width), v=get('height',height);
    const span=wall%2?b:a;
    if (X+u>span) fail(i+(X>=span?'-x':'-width'),'Проём выходит за внутреннюю длину стены ('+meters(span)+' м).');
    if (Y+v>H) fail(i+(Y>=H?'-y':'-height'),'Проём выше стены ('+meters(H)+' м).');
    const j=cuts.findIndex(c=>wall===c.wall && X<c.X+c.u && X+u>c.X && Y<c.Y+c.v && Y+v>c.Y);
    if (j>=0) fail(i+'-x','Пересечение с проёмом № '+(j+1)+'. Измените отступ или размеры.');
    area+=u*v;
    cuts.push({wall,X,Y,u,v,type});
  });
  const volume=(L*W-a*b)*H-area*t;
  const ceil=(n,d)=>Number((n+d-1n)/d);
  const base=ceil(BigInt(volume),BigInt(brick));
  const count=ceil(BigInt(volume)*BigInt(100000+rate),BigInt(brick)*100000n);
  return {L,W,a,b,H,t,area,volume,base,count,cuts,rate};
}
function meters(n) { return String(n/1000).replace('.',','); }
if (typeof module!=='undefined') module.exports={calculate,parseValue};
