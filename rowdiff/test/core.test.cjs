'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path');
const {headers, suggestKey, compare, toCsv, example} = require('../core.js');

test('替换原表与新表后优先识别 ID，同时尊重用户手选的列', () => {
  assert.equal(suggestKey(['数量'],'编号'),'数量');
  assert.equal(suggestKey(['数量','id'],'编号'),'id');
  assert.equal(suggestKey(['数量','id'],'数量'),'数量');
  assert.equal(suggestKey([]),'');
});

test('示例按编号匹配，每种变动一行，两行相同', () => {
  const r = compare(example.before, example.after, '编号');
  assert.deepEqual(r.counts, {added:1,modified:1,removed:1,equal:2});
  assert.deepEqual(r.rows.find(x => x.kind === 'modified').changes, [{field:'数量',before:'8',after:'10'}]);
});
test('识别 BOM、CRLF、TSV、引号内换行、引号转义和逗号', () => {
  const a = '\ufeffid\tv\r\n01\t"中,\r\n""文"""\r\n';
  const b = 'id,v\n01,"中,\r\n""文"""\n';
  assert.deepEqual(headers(a), ['id','v']);
  assert.equal(compare(a,b,'id').counts.equal, 1);
});
test('只改变行列顺序不会产生差异，编号保留前导零', () => {
  const a = 'id,x\n001,A\n1,B', b='x,id\nB,1\nA,001';
  assert.equal(compare(a,b,'id').counts.equal, 2);
});
test('缺少的列和存在但为空的单元格可区分', () => {
  const r = compare('id,old\nx,','id,new\nx,','id');
  assert.deepEqual(r.schema,{added:['new'],removed:['old']});
  assert.deepEqual(r.rows[0].changes,[{field:'old',before:'',after:null},{field:'new',before:null,after:''}]);
});
test('检测重复、空编号与不等宽记录', () => {
  for (const invalid of ['id,v\n01,x\n 01 ,y','id,v\n,x','id,v\nx']) {
    assert.throws(() => compare(invalid,'id,v','id'), /原表/);
  }
});
test('检测重名列、空表头、未配对引号、单元格中的未转义引号', () => {
  for (const bad of ['id,id','id,','id,v\n1,"x','id,v\n1,ab"c','id,v\n1,"x"z']) {
    assert.throws(() => compare(bad,'id,v','id'));
  }
});
test('空行被略过，只有标识列的增删也会导出', () => {
  const r = compare('\n\nid\na\n','id\n\nb\n','id');
  assert.equal(r.rows.length,2);
  assert.deepEqual(r.rows[0].changes,[{field:'id',before:'a',after:null}]);
  assert.ok(toCsv(r).startsWith('\ufeff'));
});
test('公式样式文本加单引号，双引号正确转义', () => {
  const r=compare('id,x\n1,ok','id,x\n1,"=SUM(""a"")"','id');
  assert.ok(toCsv(r).includes('"\u0027=SUM(""a"")"'));
});
test('原型属性名也能用作列名与编号', () => {
  const r = compare('__proto__,constructor\n__proto__,a','__proto__,constructor\n__proto__,b','__proto__');
  assert.equal(r.rows[0].changes[0].after,'b');
});
test('命令行读取两个示例文件，stdout 和浏览器导出一致', () => {
  const app = path.resolve(__dirname,'..');
  const res = spawnSync(process.execPath,[path.join(app,'cli.cjs'),path.join(app,'examples/before.csv'),path.join(app,'examples/after.csv'),'编号'],{encoding:'utf8'});
  assert.equal(res.status,0,res.stderr);
  assert.equal(res.stdout,toCsv(compare(example.before,example.after,'编号')));
});
