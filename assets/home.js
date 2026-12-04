'use strict';
(function homeUI(){
  const root = document.getElementById('home');
  const {el} = FoldUI;
  const row = RowDiff.compare(RowDiff.example.before,RowDiff.example.after,'编号');
  const courses = WeekCal.expand('2026-09-07',WeekCal.example);
  const bill = SplitTab.settle(SplitTab.example.people,SplitTab.example.expenses);
  const jobs = {
    rowdiff:{file:'changes.csv',title:'库存清单变动',lines:[
      ['新增 · 文件夹',row.counts.added+' 行'],['修改 · 黑色墨水','8 → 10'],['删除 · 牛皮纸袋',row.counts.removed+' 行']
    ]},
    weekcal:{file:'semester.ics',title:'这学期的课表',lines:[
      ['数据可视化','周二 / 10:00'],['交互设计','双周四 / 14:00'],['导入日历',courses.length+' 次课']
    ]},
    splittab:{file:'settlement.txt',title:'旅行结算单',lines:[
      ...bill.transfers.map(t=>[t.from+' 转给 '+t.to, SplitTab.money(t.cents)]),['总开销',SplitTab.money(bill.total)]
    ]}
  };
  const buttons = root.querySelectorAll('[data-demo]');
  function render(name){
    const job=jobs[name];
    document.getElementById('home-file').textContent=job.file;
    document.getElementById('home-result-title').textContent=job.title;
    const container=document.getElementById('home-lines');
    container.replaceChildren(...job.lines.map(([label,value])=>{
      const line=el('div','line'); line.append(el('span','',label),el('strong','numeric',value)); return line;
    }));
    for(const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.demo===name));
  }
  for(const b of buttons) b.addEventListener('click',()=>render(b.dataset.demo));
  render('rowdiff');
})();
