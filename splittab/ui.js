'use strict';
(function splitUI(){
  const q=s=>document.getElementById('st-'+s);
  const {el,option,notice,download,newId,load,save,small}=FoldUI;
  let people=[],expenses=[],editing=null,result,isExample=true;
  let storageText='当前是示例账本。改动会在此浏览器保存。';
  function sample(){ people=[...SplitTab.example.people]; expenses=SplitTab.example.expenses.map(e=>({...e,participants:[...e.participants]})); }
  function validDraft(d){
    if(!d || d.version!==1 || !Array.isArray(d.people) || !Array.isArray(d.expenses)) throw Error('草稿格式无效。');
    const ids=new Set();
    for(const e of d.expenses) { if(!e || typeof e.id!=='string' || !e.id || ids.has(e.id)) throw Error('开销编号无效。'); ids.add(e.id); }
    SplitTab.settle(d.people,d.expenses);
  }
  try {
    const d=load('splittab');
    if(d) { validDraft(d); people=d.people; expenses=d.expenses; isExample=false; storageText='已恢复本机账本。'; }
    else sample();
  } catch { sample(); storageText='当前显示示例。此浏览器的旧草稿无法读取。'; }
  function persist(){
    isExample=false;
    const ok=save('splittab',{version:1,people,expenses});
    storageText=ok?'账本已保存在此浏览器。':'浏览器未能保存草稿，可下载结算单保留明细。';
    q('storage').textContent=storageText;
  }
  function resetForm(){
    editing=null; q('form').reset(); q('form-title').textContent='记一笔开销'; q('submit').textContent='记入账本';
    for(const c of q('checks').querySelectorAll('input')) c.checked=true;
    q('cancel').hidden=true; notice(q('form-status'));
  }
  function showMembers(selected=people, payer=q('payer').value){
    q('people').replaceChildren(); q('checks').replaceChildren();
    q('npeople').textContent=people.length+' 人';
    if(!people.length) q('people').append(el('span','note','先添加一起分账的人。'));
    q('payer').replaceChildren(...people.map(p=>option(p,p)));
    if(people.includes(payer)) q('payer').value=payer;
    for(const p of people) {
      const chip=el('span','chip'); chip.append(el('span','',p));
      const used=expenses.some(e=>e.payer===p || e.participants.includes(p));
      if(!used) chip.append(small('×',()=>{
        const keep=checked().filter(name=>name!==p); people=people.filter(name=>name!==p); persist(); showMembers(keep); render();
      },'移除成员'+p));
      q('people').append(chip);
      const label=el('label','check'), input=el('input'); input.type='checkbox'; input.value=p; input.checked=selected.includes(p);
      label.append(input,document.createTextNode(p)); q('checks').append(label);
    }
    q('submit').disabled=!people.length;
  }
  function checked(){return Array.from(q('checks').querySelectorAll('input:checked'),x=>x.value);}
  function edit(e){
    editing=e.id; q('title').value=e.title; q('amount').value=(e.cents/100).toFixed(2);
    showMembers(e.participants,e.payer);
    q('form-title').textContent='编辑开销'; q('submit').textContent='保存修改'; q('cancel').hidden=false;
    notice(q('form-status')); q('title').focus();
  }
  function remove(id){
    const keep=checked(); expenses=expenses.filter(e=>e.id!==id); if(editing===id) resetForm();
    persist(); showMembers(editing===null?people:keep); render();
  }
  function render(){
    result=SplitTab.settle(people,expenses); q('storage').textContent=storageText;
    q('nexpenses').textContent=expenses.length+' 笔'; q('total').textContent=SplitTab.money(result.total);
    q('items').replaceChildren(); q('transfers').replaceChildren(); q('balances').replaceChildren();
    q('copy-text').hidden=true; notice(q('copy-status'));
    q('download').disabled=!expenses.length; q('copy').disabled=!expenses.length;
    if(!expenses.length) q('items').append(el('p','empty','账本里还没有开销。'));
    for(const e of [...result.items].reverse()) {
      const item=el('article','item'), head=el('div','item-head'), buttons=el('div','actions');
      buttons.append(small('编辑',()=>edit(e),'编辑'+e.title),small('删除',()=>remove(e.id),'删除'+e.title));
      head.append(el('h3','',e.title),buttons);
      item.append(head,el('p','note',e.payer+' 垫付 '+SplitTab.money(e.cents)),el('p','note',e.shares.map(s=>s.name+' '+SplitTab.money(s.cents)).join(' · '))); q('items').append(item);
    }
    if(!result.transfers.length) q('transfers').append(el('p','empty',expenses.length?'账目已平，无需转账。':'记下第一笔开销后，这里会列出谁转给谁。'));
    for(const t of result.transfers) {
      const row=el('div','transfer'); row.append(el('span','',t.from+' 转给 '+t.to),el('strong','numeric',SplitTab.money(t.cents))); q('transfers').append(row);
    }
    for(const b of result.balances) {
      const tr=el('tr');
      tr.append(el('td','',b.name),el('td','numeric',SplitTab.money(b.paid)),el('td','numeric',SplitTab.money(b.share)),el('td','numeric',(b.net>0?'+':'')+SplitTab.money(b.net)));
      q('balances').append(tr);
    }
  }
  q('person-form').addEventListener('submit',e=>{
    e.preventDefault(); const p=q('person').value.trim();
    if(!p || people.includes(p)){ notice(q('person-status'),'请使用非空且不重复的成员名。',true); return; }
    const keep=checked(); people=[...people,p]; q('person').value=''; persist(); showMembers([...keep,p]); render(); notice(q('person-status'),'已添加「'+p+'」。');
  });
  q('form').addEventListener('submit',e=>{
    e.preventDefault();
    try {
      const expense={id:editing||newId(),title:q('title').value.trim(),cents:SplitTab.cents(q('amount').value),payer:q('payer').value,participants:checked()};
      const next=editing?expenses.map(x=>x.id===editing?expense:x):[...expenses,expense];
      SplitTab.settle(people,next); expenses=next; resetForm(); persist(); showMembers(); render(); notice(q('form-status'),'已保存「'+expense.title+'」。');
    } catch(error) { notice(q('form-status'),error.message,true); }
  });
  q('cancel').addEventListener('click',()=>{resetForm();showMembers();});
  q('download').addEventListener('click',()=>download('splittab-settlement.txt',SplitTab.report(result),'text/plain;charset=utf-8'));
  q('copy').addEventListener('click',async()=>{
    const text=SplitTab.report(result);
    try { await navigator.clipboard.writeText(text); notice(q('copy-status'),'已复制结算单。'); }
    catch { const a=q('copy-text'); a.value=text; a.hidden=false; a.focus(); a.select(); notice(q('copy-status'),'结算单已选中，可用系统复制操作。'); }
  });
  function replace(withExample){
    if((people.length||expenses.length)&&!isExample&&!confirm('替换当前账本？现有成员和开销会被移除。')) return;
    if(withExample) sample(); else {people=[];expenses=[];}
    resetForm(); notice(q('person-status')); q('person').value=''; persist(); isExample=withExample; showMembers();render();
  }
  q('sample').addEventListener('click',()=>replace(true)); q('clear').addEventListener('click',()=>replace(false));
  showMembers();render();
})();
