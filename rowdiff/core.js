/* RowDiff uses the same implementation in the browser and Node.js. */
(function () {
  'use strict';
  const api = (function rowDiff(){
  function delimiterOf(text) {
    let quoted = false, commas = 0, tabs = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') {
        if (quoted && text[i + 1] === '"') i++;
        else quoted = !quoted;
      } else if (!quoted) {
        if (c === '\r' || c === '\n') break;
        if (c === ',') commas++;
        if (c === '\t') tabs++;
      }
    }
    return tabs > commas ? '\t' : ',';
  }

  function records(source, headerOnly = false) {
    const text = String(source).replace(/^\uFEFF/, '').replace(/^(?:\r\n|\n|\r)+/, '');
    const delimiter = delimiterOf(text);
    const rows = [];
    let row = [], field = '', state = 'plain', active = false;
    function finish() {
      row.push(field);
      if (active) rows.push(row);
      row = []; field = ''; state = 'plain'; active = false;
    }
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (state === 'quoted') {
        if (c !== '"') field += c;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else if (c === delimiter) {
        row.push(field); field = ''; state = 'plain'; active = true;
      } else if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        finish();
        if (headerOnly && rows.length) return rows;
      } else if (state === 'closed') {
        throw Error('引号结束后应当是分隔符或换行。');
      } else if (c === '"') {
        if (field) throw Error('字段内部的引号需要用两个双引号转义。');
        active = true; state = 'quoted';
      } else {
        active = true; field += c;
      }
    }
    if (state === 'quoted') throw Error('有一个带引号的字段没有结束。');
    finish();
    return rows;
  }

  function columns(row) {
    if (!row) throw Error('请先填入含表头的表格。');
    const names = row.map(name => name.trim());
    if (names.some(name => !name)) throw Error('表头含有空列名，请给每列命名。');
    if (new Set(names).size !== names.length) throw Error('表头含有重名列。');
    return names;
  }

  function headers(text) { return columns(records(text, true)[0]); }

  function suggestKey(common, preferred = '') {
    if (common.includes(preferred)) return preferred;
    const names = /^(?:id|编号|学号|订单号|工号|货号|sku)$/i;
    return common.find(name => names.test(name)) || common[0] || '';
  }

  function table(text, tag) {
    try {
      const [first, ...rows] = records(text);
      const names = columns(first);
      rows.forEach((row, i) => {
        if (row.length !== names.length) throw Error(`第 ${i + 2} 条记录有 ${row.length} 列，表头有 ${names.length} 列。`);
      });
      return {names, rows};
    } catch (error) { throw Error(`${tag}：${error.message}`); }
  }

  function indexRows(table, key, tag) {
    const col = table.names.indexOf(key);
    if (col === -1) throw Error(`${tag}没有「${key}」列。`);
    const map = new Map();
    table.rows.forEach((row, i) => {
      const id = row[col].trim();
      if (!id) throw Error(`${tag}第 ${i + 2} 条记录的「${key}」为空。`);
      if (map.has(id)) throw Error(`${tag}的「${key}」有重复值「${id}」。请选择真正唯一的列。`);
      map.set(id, row);
    });
    return map;
  }

  function compare(oldText, newText, key) {
    const oldTable = table(oldText, '原表'), newTable = table(newText, '新表');
    if (!key) throw Error('请选择两张表共有的唯一标识列。');
    const oldRows = indexRows(oldTable, key, '原表'), newRows = indexRows(newTable, key, '新表');
    const oldCols = new Map(oldTable.names.map((c, i) => [c, i]));
    const newCols = new Map(newTable.names.map((c, i) => [c, i]));
    const fields = [...new Set([...oldTable.names, ...newTable.names])].filter(c => c !== key);
    const counts = {added: 0, modified: 0, removed: 0, equal: 0};
    const rows = [];
    for (const id of new Set([...oldRows.keys(), ...newRows.keys()])) {
      const before = oldRows.get(id), after = newRows.get(id);
      const kind = !before ? 'added' : !after ? 'removed' : 'modified';
      const changes = [];
      for (const field of fields) {
        const oldValue = before?.[oldCols.get(field)] ?? null;
        const newValue = after?.[newCols.get(field)] ?? null;
        if (oldValue !== newValue) changes.push({field, before: oldValue, after: newValue});
      }
      if (kind === 'modified' && !changes.length) { counts.equal++; continue; }
      if (!changes.length) changes.push({field: key, before: before ? id : null, after: after ? id : null});
      counts[kind]++;
      rows.push({id, kind, changes});
    }
    const schema = {
      added: newTable.names.filter(c => !oldCols.has(c)),
      removed: oldTable.names.filter(c => !newCols.has(c))
    };
    return {key, counts, rows, schema};
  }

  const labels = {added: '新增', modified: '修改', removed: '删除', equal: '相同'};
  function csvCell(value) {
    let text = String(value ?? '');
    if (/^[\t\r\n]|^\s*[=+\-@]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function toCsv(result) {
    const lines = [['状态', '行标识', '字段', '原值', '新值', '原值存在', '新值存在']];
    for (const row of result.rows) for (const c of row.changes) {
      lines.push([labels[row.kind], row.id, c.field, c.before, c.after, c.before !== null ? '是' : '否', c.after !== null ? '是' : '否']);
    }
    return '\uFEFF' + lines.map(line => line.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }
  const example = {
    before: '编号,物品,数量\nA-101,速写本,12\nA-102,黑色墨水,8\nA-103,牛皮纸袋,20\nA-104,标签贴,5',
    after: '物品,编号,数量\n黑色墨水,A-102,10\n速写本,A-101,12\n标签贴,A-104,5\n文件夹,A-105,6'
  };
  return {headers, suggestKey, compare, toCsv, labels, example};
})();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.RowDiff = api;
})();
