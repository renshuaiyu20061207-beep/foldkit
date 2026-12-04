'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {cents,money,settle,report,example} = require('../core.js');
const people=['a','b','c'];
const expense=(value,payer='a',participants=people)=>({title:'共享费用',cents:value,payer,participants});

test('金额按十进制解析，不引入浮点误差', () => {
  assert.equal(cents('001.09'),109); assert.equal(cents('0.1'),10); assert.equal(cents('999999999.99'),99999999999);
  for(const bad of ['-1','0','1.005','1e3','NaN','','1000000000']) assert.throws(()=>cents(bad));
});
test('示例三笔共 ¥195，两次转账能结清', () => {
  const r=settle(example.people,example.expenses);
  assert.equal(r.total,19500);
  assert.deepEqual(r.transfers,[{from:'小川',to:'小林',cents:4000},{from:'阿禾',to:'小林',cents:2500}]);
});
test('除不尽的分按名单顺序分配，与勾选顺序无关', () => {
  const r=settle(people,[expense(100,'a',['c','a','b'])]);
  assert.deepEqual(r.items[0].shares,[{name:'a',cents:34},{name:'b',cents:33},{name:'c',cents:33}]);
});
test('金额小于人数时仍然守恒', () => {
  const r=settle(people,[expense(1,'c')]);
  assert.deepEqual(r.transfers,[{from:'a',to:'c',cents:1}]);
});
test('垫付人可以不参加分摊，单人或空账本不产生转账', () => {
  assert.deepEqual(settle(people,[expense(40,'a',['b'])]).transfers,[{from:'b',to:'a',cents:40}]);
  assert.deepEqual(settle(['a'],[expense(100,'a',['a'])]).transfers,[]);
  assert.deepEqual(settle([],[]).transfers,[]);
});
test('拒绝重复成员、未知垫付人、空分摊组和无效金额', () => {
  assert.throws(()=>settle(['a','a'],[]));
  for(const e of [expense(1,'x'),expense(1,'a',[]),expense(1,'a',['b','b']),expense(-1),expense(1.5)]) {
    assert.throws(()=>settle(people,[e]));
  }
});
test('相互垫付可以直接抵消；名字也可以是 JavaScript 属性名', () => {
  const p=['constructor','__proto__'];
  assert.deepEqual(settle(p,[expense(30,p[0],p),expense(30,p[1],p)]).transfers,[]);
});
test('结算单包含转账、逐笔分摊和中文金额符号', () => {
  const r=settle(example.people,example.expenses), text=report(r);
  assert.ok(text.includes('小川 转给 小林 ¥40.00')); assert.ok(text.includes('阿禾 ¥15.00'));
  assert.equal(money(-101),'−¥1.01');
});
test('250 本可复现的混合账本：每笔守恒，所有转账后余额均为零', () => {
  let seed=67;
  function random(max) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed%max; }
  for(let n=0;n<250;n++) {
    const names=Array.from({length:2+random(8)},(_,j)=>'p'+j);
    const rows=Array.from({length:1+random(18)},()=>{
      const selected=names.filter(()=>random(7)<4);
      return expense(1+random(250000),names[random(names.length)],selected.length?selected:[names[0]]);
    });
    const r=settle(names,rows), balance=new Map(r.balances.map(a=>[a.name,a.net]));
    for(const e of r.items) assert.equal(e.shares.reduce((a,s)=>a+s.cents,0),e.cents);
    for(const t of r.transfers) {
      assert.ok(t.cents>0);
      balance.set(t.from,balance.get(t.from)+t.cents); balance.set(t.to,balance.get(t.to)-t.cents);
    }
    assert.ok([...balance.values()].every(x=>x===0));
  }
});
