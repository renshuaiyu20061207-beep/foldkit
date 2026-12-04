'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {weeks,monday,expand,conflicts,toIcs,example} = require('../core.js');

test('支持交叠区间、中文分隔符，并在去重后筛选单双周', () => {
  assert.deepEqual(weeks('1-4，3至6、8','even'),[2,4,6,8]);
  assert.deepEqual(weeks('1, 2, 5-9','odd'),[1,5,7,9]);
});
test('无有效周次、超范围和反向区间会报错', () => {
  for(const x of ['','0','33','1-33','4-2','1,','1.5']) assert.throws(()=>weeks(x));
  assert.throws(()=>weeks('1','even')); assert.throws(()=>weeks('1','other'));
});
test('只接受有效的周一日期', () => {
  assert.equal(new Date(monday('2026-09-07')).getUTCDay(),1);
  for(const bad of ['2026-09-08','2026-02-30','202x-02-01']) assert.throws(()=>monday(bad));
});
test('示例共 12 次，第二周含两门课', () => {
  const events=expand('2026-09-07',example);
  assert.equal(events.length,12);
  assert.deepEqual(events.filter(e=>e.week===2).map(e=>e.date),['2026-09-15','2026-09-17']);
});
test('跨年与闰日的排课以日历日期为准', () => {
  const c={...example[0],weekday:4,weeks:'1,2'};
  assert.equal(expand('2024-02-26',[c])[0].date,'2024-02-29');
  assert.equal(expand('2025-12-29',[c])[0].date,'2026-01-01');
});
test('真正重叠会标记两次课，首尾相接可共存', () => {
  const c={...example[0],weeks:'1'};
  assert.equal(conflicts(expand('2026-09-07',[c,{...c,id:'next',start:c.end,end:'12:00'}])).size,0);
  assert.equal(conflicts(expand('2026-09-07',[c,{...c,id:'inside',start:'10:15',end:'10:30'}])).size,2);
});
test('无效时间、课程编号和重复课程编号会报错', () => {
  for(const patch of [{end:'09:00'},{start:'24:00'},{id:'bad\nid'},{weekday:0}]) {
    assert.throws(()=>expand('2026-09-07',[{...example[0],...patch}]));
  }
  assert.throws(()=>expand('2026-09-07',[example[0],example[0]]),/重复/);
});
test('按北京时间导出 UTC，即使事件在 UTC 的前一天', () => {
  const c={...example[0],weeks:'1',weekday:1,start:'00:30',end:'01:20'};
  const ics=toIcs(expand('2026-09-07',[c]),new Date('2026-01-01T00:00:00Z'));
  assert.ok(ics.includes('DTSTART:20260906T163000Z\r\nDTEND:20260906T172000Z'));
  assert.ok(ics.includes('DTSTAMP:20260101T000000Z'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});
test('中文和 emoji 按 UTF-8 字节折行，换行与标点可还原', () => {
  const c={...example[0],name:'中🙂'.repeat(30),place:'A,B;C\\D\n教室',weeks:'1'};
  const ics=toIcs(expand('2026-09-07',[c]));
  for(const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line)<=75);
  const unfolded=ics.replace(/\r\n /g,'');
  assert.ok(unfolded.includes('SUMMARY:'+c.name+'\r\n'));
  assert.ok(unfolded.includes('LOCATION:A\\,B\\;C\\\\D\\n教室'));
});
test('多次导出同一课次有稳定标识，不同课次标识各不相同', () => {
  const e=expand('2026-09-07',example);
  const ids=s=>s.split('\r\n').filter(l=>l.startsWith('UID:'));
  assert.deepEqual(ids(toIcs(e,new Date(0))),ids(toIcs(e,new Date(1e8))));
  assert.equal(new Set(ids(toIcs(e))).size,e.length);
});
