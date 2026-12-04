/* WeekCal uses the same implementation in the browser and Node.js. */
(function () {
  'use strict';
  const api = (function weekCal(){
  const weekdays = ['','周一','周二','周三','周四','周五','周六','周日'];
  const frequencies = {all:'每周', odd:'单周', even:'双周'};
  const day = 86400000;
  function monday(value) {
    if (typeof value !== 'string' || !/^(?:19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) throw Error('请输入 1900 至 2199 年之间的开学日期。');
    const d = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== value) throw Error('开学日期无效。');
    if (d.getUTCDay() !== 1) throw Error('第一周的起始日应为周一。');
    return +d;
  }
  function weeks(spec, frequency = 'all') {
    if (!Object.hasOwn(frequencies, frequency)) throw Error('周次类型无效。');
    const out = new Set();
    for (const part of String(spec).trim().split(/[,，、]/u)) {
      const m = /^(\d{1,2})(?:\s*[-–—~至]\s*(\d{1,2}))?$/u.exec(part.trim());
      if (!m) throw Error('周次可写作 1-8,10 或 1,3,5。');
      const start = +m[1], end = +(m[2] ?? m[1]);
      if (start < 1 || end > 32 || end < start) throw Error('周次范围应在 1 至 32 之间，起点应小于等于终点。');
      for (let w = start; w <= end; w++) {
        if (frequency === 'all' || w % 2 === (frequency === 'odd' ? 1 : 0)) out.add(w);
      }
    }
    if (!out.size) throw Error('所选单双周规则下没有上课周。');
    return [...out].sort((a,b) => a-b);
  }
  function validate(course) {
    if (!course || !/^[\w-]{1,90}$/.test(course.id ?? '')) throw Error('课程编号无效。');
    if (typeof course.name !== 'string' || !course.name.trim()) throw Error('请填写课程名称。');
    if (typeof course.place !== 'string') throw Error('上课地点格式无效。');
    if (!Number.isInteger(course.weekday) || course.weekday < 1 || course.weekday > 7) throw Error('请选择上课星期。');
    const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!timePattern.test(course.start) || !timePattern.test(course.end) || course.start >= course.end) throw Error('下课时间应晚于当天的上课时间。');
    return weeks(course.weeks, course.frequency);
  }
  function expand(term, courses) {
    const base = monday(term), events = [], ids = new Set();
    for (const c of courses) {
      const included = validate(c);
      if (ids.has(c.id)) throw Error('课表中有重复的课程编号。');
      ids.add(c.id);
      for (const w of included) {
        const date = new Date(base + ((w-1)*7 + c.weekday-1)*day).toISOString().slice(0,10);
        events.push({courseId:c.id, name:c.name.trim(), place:c.place.trim(), weekday:c.weekday, week:w, date, start:c.start, end:c.end});
      }
    }
    return events.sort((a,b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.courseId.localeCompare(b.courseId));
  }
  function conflicts(events) {
    const collisions = new Set(), active = [];
    for (const e of events) {
      for (let i = active.length - 1; i >= 0; i--) {
        const other = active[i];
        if (other.date !== e.date || other.end <= e.start) active.splice(i,1);
        else { collisions.add(other); collisions.add(e); }
      }
      active.push(e);
    }
    return collisions;
  }
  function escapeText(value) {
    return String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g, c => '\\' + c);
  }
  function fold(line) {
    const enc = new TextEncoder(), parts = [];
    let current = '', length = 0;
    for (const c of line) {
      const size = enc.encode(c).length;
      if (length + size > 75) { parts.push(current); current = ' '; length = 1; }
      current += c; length += size;
    }
    return [...parts, current].join('\r\n');
  }
  function stamp(d) { return d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'); }
  function toIcs(events, generatedAt = new Date()) {
    if (!events.length) throw Error('先添加至少一门课程，再导出日历。');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Foldkit//WeekCal//ZH-CN','CALSCALE:GREGORIAN'];
    const changedAt = stamp(generatedAt);
    for (const e of events) {
      const instant = time => stamp(new Date(e.date + 'T' + time + ':00+08:00'));
      lines.push('BEGIN:VEVENT',`UID:${e.courseId}-${e.date}@weekcal.foldkit.invalid`,'DTSTAMP:'+changedAt,'DTSTART:'+instant(e.start),'DTEND:'+instant(e.end),'SUMMARY:'+escapeText(e.name));
      if (e.place) lines.push('LOCATION:'+escapeText(e.place));
      lines.push('DESCRIPTION:'+escapeText('第 '+e.week+' 周 · '+weekdays[e.weekday]),'END:VEVENT');
    }
    return [...lines,'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  const example = [
    {id:'demo-viz',name:'数据可视化',place:'理学楼 302',weekday:2,start:'10:00',end:'11:35',weeks:'1-8',frequency:'all'},
    {id:'demo-design',name:'交互设计',place:'设计楼 205',weekday:4,start:'14:00',end:'15:35',weeks:'1-8',frequency:'even'}
  ];
  return {weekdays, frequencies, monday, weeks, validate, expand, conflicts, toIcs, example};
})();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.WeekCal = api;
})();
