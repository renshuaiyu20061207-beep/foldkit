'use strict';
(function weekUI(){
  const q=s=>document.getElementById('wc-'+s);
  const {el,option,notice,download,newId,load,save,small}=FoldUI;
  let courses=[], editing=null, events=[], termOK=true, isExample=true;
  let term='2026-09-07';
  let storageText='当前是示例课表。改动会在此浏览器保存。';
  function fresh(){ return WeekCal.example.map(c=>({...c})); }
  function validateDraft(d) {
    if(!d || d.version!==1 || !Array.isArray(d.courses)) throw Error('草稿格式无效。');
    WeekCal.expand(d.term,d.courses);
  }
  try {
    const d=load('weekcal');
    if(d) { validateDraft(d); courses=d.courses; term=d.term; isExample=false; storageText='已恢复本机课表。'; }
    else courses=fresh();
  } catch { courses=fresh(); storageText='当前显示示例。此浏览器的旧草稿无法读取。'; }
  q('term').value=term;
  for(let i=1;i<=7;i++) q('day').append(option(WeekCal.weekdays[i],String(i)));
  function persist(){
    isExample=false;
    const ok=save('weekcal',{version:1,term,courses});
    storageText=ok?'课表已保存在此浏览器。':'浏览器未能保存草稿，可下载 ICS 保留当前课表。';
    q('storage').textContent=storageText;
  }
  function preview(){
    const selected=Number(q('preview-week').value);
    const collision=WeekCal.conflicts(events);
    const visible=events.filter(e=>e.week===selected);
    const container=q('preview'); container.replaceChildren();
    if(!visible.length) {container.append(el('p','empty',termOK?'本周没有课程。':'请先修正学期起始日。')); return;}
    for(const e of visible){
      const item=el('div','item'), head=el('div','item-head');
      head.append(el('h3','',e.name),el('span','pill'+(collision.has(e)?' warn':''),collision.has(e)?'时间重叠':WeekCal.weekdays[e.weekday]));
      item.append(head,el('p','note',`${e.date} · ${e.start}–${e.end}`+(e.place?' · '+e.place:'')));
      container.append(item);
    }
  }
  function resetForm(){
    editing=null; q('form').reset(); q('form-title').textContent='添加课程'; q('submit').textContent='添加课程';
    q('cancel').hidden=true; notice(q('form-status'));
  }
  function edit(c){
    editing=c.id;
    for(const key of ['name','place','start','end','weeks','frequency']) q(key).value=c[key];
    q('day').value=String(c.weekday); q('form-title').textContent='编辑课程'; q('submit').textContent='保存修改';
    q('cancel').hidden=false; notice(q('form-status')); q('name').focus();
  }
  function remove(id){
    courses=courses.filter(c=>c.id!==id); if(editing===id) resetForm();
    persist(); render();
  }
  function render(){
    q('storage').textContent=storageText;
    q('list').replaceChildren(); q('ncourses').textContent=courses.length+' 门';
    if(!courses.length) q('list').append(el('p','empty','还没有课程，可以先添加一门。'));
    for(const c of courses) {
      const item=el('article','item'), top=el('div','item-head'), controls=el('div','actions');
      controls.append(small('编辑',()=>edit(c),'编辑'+c.name),small('删除',()=>remove(c.id),'删除'+c.name));
      top.append(el('h3','',c.name),controls);
      item.append(top,el('p','note',`${WeekCal.weekdays[c.weekday]} ${c.start}–${c.end} · ${c.weeks} 周（${WeekCal.frequencies[c.frequency]}）`+(c.place?' · '+c.place:'')));
      q('list').append(item);
    }
    try { events=WeekCal.expand(q('term').value,courses); termOK=true; notice(q('term-status')); }
    catch(e) { events=[]; termOK=false; notice(q('term-status'),e.message,true); }
    q('export').disabled=!termOK || !events.length; q('submit').disabled=!termOK;
    q('stats').replaceChildren(...[[courses.length,'门课程'],[events.length,'次上课']].map(([n,text])=>{
      const s=el('div','stat'); s.append(el('strong','stat-num',String(n)),el('span','stat-label',text)); return s;
    }));
    const nconf=WeekCal.conflicts(events).size;
    q('conflicts').textContent=nconf?`${nconf} 次课与其他课程时间重叠，请核对。`:events.length?'课程时间没有重叠。':'';
    const max=events.reduce((n,e)=>Math.max(n,e.week),1);
    const old=Number(q('preview-week').value)||1;
    q('preview-week').replaceChildren(...Array.from({length:max},(_,i)=>option('第 '+(i+1)+' 周',String(i+1))));
    q('preview-week').value=String(Math.min(old,max)); preview();
  }
  q('term').addEventListener('input',()=>{ render(); if(termOK) {term=q('term').value;persist();} });
  q('form').addEventListener('submit',e=>{
    e.preventDefault();
    const c={id:editing||newId(),name:q('name').value.trim(),place:q('place').value.trim(),weekday:Number(q('day').value),start:q('start').value,end:q('end').value,weeks:q('weeks').value.trim(),frequency:q('frequency').value};
    try {
      WeekCal.validate(c); WeekCal.monday(q('term').value);
      if(editing) courses=courses.map(x=>x.id===editing?c:x); else courses=[...courses,c];
      resetForm(); persist(); render(); notice(q('form-status'),'已保存「'+c.name+'」。');
    } catch(error) { notice(q('form-status'),error.message,true); }
  });
  q('cancel').addEventListener('click',resetForm);
  q('preview-week').addEventListener('change',preview);
  q('export').addEventListener('click',()=>{if(events.length&&termOK) download('weekcal-'+term+'.ics',WeekCal.toIcs(events),'text/calendar;charset=utf-8');});
  function replace(withExample){
    if(courses.length&&!isExample&&!confirm('替换当前课表？已录入的课程会被移除。')) return;
    if(withExample) { courses=fresh(); term='2026-09-07'; } else {
      courses=[];
      const today=new Date();
      const utc=new Date(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()));
      utc.setUTCDate(utc.getUTCDate()-(utc.getUTCDay()+6)%7);
      term=utc.toISOString().slice(0,10);
    }
    q('term').value=term; resetForm(); persist(); isExample=withExample; render();
  }
  q('sample').addEventListener('click',()=>replace(true)); q('clear').addEventListener('click',()=>replace(false));
  render();
})();
