'use strict';
const assert=require('node:assert/strict');
const {calculate,parseValue}=require('./model');
const defaults={mode:'out',l:'2,4',w:'1.92',h:'.6',r:15,t:120};
const door={type:'door',width:'.5',height:'.6',x:'.83',wall:0};
const calc=(params={})=>calculate({...defaults,...params});
const m=calc({holes:[door]});
assert.deepEqual([m.a*m.b,m.area,m.volume,m.base,m.count],[3628800,300000,551520000,160,184]);
for (const bad of ['',0,'1.0001','-1','1e2','1.','1,2.3','Infinity','NaN','100.001','0x1']) assert.throws(()=>parseValue(bad));
for(const r of [-1,100.001]) assert.throws(()=>calc({r}));
for(const t of [120,240]){
  for(const key of ['l','w']){
    assert.throws(()=>calc({t,[key]:2*t/1000}));
    assert.ok(calc({t,[key]:(2*t+1)/1000}).volume>0);
  }
  for(let i=1;i<=2000;i++){
    const a=1+i*31,b=1+i*47,H=1+i*41,r=i*37;
    const inputs={t,h:H/1000,r:r/1000};
    const outside=calc({...inputs,l:(a+2*t)/1000,w:(b+2*t)/1000});
    assert.deepEqual(outside,calc({...inputs,mode:'in',l:a/1000,w:b/1000}));
    const V=BigInt(2*t*(a+b+2*t))*BigInt(H);
    assert.equal(BigInt(outside.volume),V);
    const total=V*BigInt(100000+r),unit=345600000000n,n=BigInt(outside.count);
    assert.ok((n-1n)*unit<total && n*unit>=total);
  }
}
const hole={type:'window',x:0,y:0,width:'.3',height:'.3',wall:0};
const pair=p=>calc({holes:[hole,{...hole,...p}]});
for (const p of [{x:'.299'},{y:'.299'},{x:1.861},{y:.301},{wall:1,x:1.381},{width:0},{x:-1}]) assert.throws(()=>pair(p));
for (const p of [{x:'.3'},{y:'.3'},{wall:1,x:1.38},{wall:2},{wall:3}]) assert.equal(pair(p).area,180000);
assert.equal(calc().base,170);
assert.equal(calc({h:'.601'}).base,171);
assert.equal(calc({r:0}).count,170);
assert.equal(calc({r:100}).count,340);
assert.equal(calc({r:'.001'}).count,171);
assert.equal(calc({t:240}).volume,1105920000);
console.log('OK: 4000 paired contours and boundary cases');
const tiny={type:'window',width:'.001',height:'.001',x:0,y:0,wall:0};
assert.equal(calc({holes:[tiny]}).base,170);
assert.equal(calc({mode:'in',l:'.001',w:'.001',h:'.001'}).base,1);
assert.equal(calc({mode:'in',l:'.001',w:'.001',h:'.001',r:100}).count,1);
assert.throws(()=>calc({mode:'in',l:100}));
const maximum=calc({l:100,w:100,h:100,t:240,r:100});
assert.equal(maximum.count,Math.ceil(19153.92/.003456));
