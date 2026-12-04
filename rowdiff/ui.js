'use strict';
(function rowUI(){
  const q = s => document.getElementById('rd-'+s);
  const {el,option,notice,download}=FoldUI;
  const inputs = {before:q('before'),after:q('after')};
  const versions = {before:0,after:0};
  let result=null,filter='all',limit=0;
  let preferredKey='';
  const chunkSize=100, maxFile=4*1024*1024;
  function keys(){
    let common=[];
    try {
      const next=new Set(RowDiff.headers(inputs.after.value));
      common=RowDiff.headers(inputs.before.value).filter(x=>next.has(x));
    } catch { /* The comparison action reports the record-specific error. */ }
    q('key').replaceChildren(...(common.length?common.map(x=>option(x,x)):[option('请先填入共有表头','')]));
    q('key').value=RowDiff.suggestKey(common,preferredKey);
  }
  function invalidate(){
    result=null; q('results').hidden=true; q('export').disabled=true;
    notice(q('status'),'数据已更改，点击「比较两张表」查看新结果。');
  }
  function valueCell(value){
    const c=el('td','value',value===null?'—':value===''?'（空）':value);
    if(value===null) c.setAttribute('aria-label','字段不存在');
    return c;
  }
  function showRows(){
    const rows=result.rows.filter(r=>filter==='all'||r.kind===filter);
    const body=q('body'), frag=document.createDocumentFragment();
    let total=0, shown=0;
    for(const row of rows) {
      total+=row.changes.length;
      for(const change of row.changes) {
        if(shown>=limit) break;
        const tr=el('tr'), td=el('td');
        td.append(el('span','pill '+row.kind,RowDiff.labels[row.kind]));
        tr.append(td,el('td','mono',row.id),el('td','',change.field),valueCell(change.before),valueCell(change.after));
        frag.append(tr); shown++;
      }
    }
    body.replaceChildren(frag);
    q('empty').hidden=!!total;
    q('empty').textContent=result.rows.length?'当前筛选没有记录。':'没有行数据差异。';
    q('more').hidden=total<=shown;
    q('pages').textContent=total?`显示 ${shown} / ${total} 条字段明细`:'';
    for(const b of q('filters').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
  }
  function compare(){
    try {
      result=RowDiff.compare(inputs.before.value,inputs.after.value,q('key').value);
      q('results').hidden=false; q('export').disabled=false;
      const stats=Object.entries(RowDiff.labels).map(([kind,label])=>{
        const s=el('div','stat'); s.append(el('strong','stat-num',String(result.counts[kind])),el('span','stat-label',label+'行')); return s;
      });
      q('stats').replaceChildren(...stats);
      const {added,removed}=result.schema;
      q('schema').textContent=[added.length?'新增列：'+added.join('、'):'',removed.length?'移除列：'+removed.join('、'):''].filter(Boolean).join('。');
      filter='all'; limit=chunkSize; showRows();
      notice(q('status'),`已按「${result.key}」对齐，找到 ${result.rows.length} 行变动。`);
    } catch(e) { result=null; q('results').hidden=true; q('export').disabled=true; notice(q('status'),e.message,true); }
  }
  for(const [side,input] of Object.entries(inputs)) {
    input.addEventListener('input',()=>{ versions[side]++; keys(); invalidate(); });
    q('file-'+side).addEventListener('change',async event=>{
      const control=event.currentTarget, file=control.files[0]; control.value='';
      if(!file) return;
      const version=++versions[side];
      try {
        if(file.size>maxFile) throw Error('单个文件大小上限为 4 MiB。');
        const raw=await file.arrayBuffer();
        const data=new TextDecoder('utf-8',{fatal:true}).decode(raw);
        if(version!==versions[side]) return;
        input.value=data; keys(); invalidate(); notice(q('status'),`已导入 ${file.name}，可开始比较。`);
      } catch(e){ if(version===versions[side]) notice(q('status'),e instanceof TypeError?'文件编码不是 UTF-8，请转存后再导入。':e.message,true); }
    });
  }
  for(const [kind,label] of Object.entries({all:'全部',added:'新增',modified:'修改',removed:'删除'})){
    const b=el('button','',label); b.type='button'; b.dataset.filter=kind;
    b.addEventListener('click',()=>{filter=kind;limit=chunkSize;showRows();}); q('filters').append(b);
  }
  function example(){
    for(const side of Object.keys(inputs)) { versions[side]++; inputs[side].value=RowDiff.example[side]; }
    preferredKey='编号'; keys(); compare();
  }
  q('compare').addEventListener('click',compare);
  q('key').addEventListener('change',()=>{preferredKey=q('key').value;invalidate();});
  q('more').addEventListener('click',()=>{limit+=chunkSize;showRows();});
  q('export').addEventListener('click',()=>{if(result) download('rowdiff-changes.csv',RowDiff.toCsv(result),'text/csv;charset=utf-8');});
  q('example').addEventListener('click',()=>{
    if((inputs.before.value!==RowDiff.example.before || inputs.after.value!==RowDiff.example.after) &&
        (inputs.before.value || inputs.after.value) && !confirm('用示例替换当前两张表？')) return;
    example();
  });
  example();
})();
