/* SplitTab uses the same implementation in the browser and Node.js. */
(function () {
  'use strict';
  const api = (function splitTab(){
  function cents(raw) {
    const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(String(raw).trim());
    if (!match) throw Error('请输入大于零的金额，最多保留两位小数，整数部分最多九位。');
    const value = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2,'0'));
    if (!value) throw Error('金额应大于零。');
    return value;
  }
  function money(value) {
    const abs = Math.abs(value);
    return (value < 0 ? '−' : '') + '¥' + Math.floor(abs/100).toLocaleString('en-US') + '.' + String(abs%100).padStart(2,'0');
  }
  function amounts(people, expense) {
    if (!expense || typeof expense.title !== 'string' || !expense.title.trim()) throw Error('请填写这笔开销的名称。');
    if (!Number.isSafeInteger(expense.cents) || expense.cents < 1 || expense.cents > 99999999999) throw Error('这笔开销的金额无效。');
    if (!people.includes(expense.payer)) throw Error('垫付人应是账本成员。');
    if (!Array.isArray(expense.participants) || !expense.participants.length) throw Error('请至少勾选一位参与分摊的人。');
    const included = new Set(expense.participants);
    if (included.size !== expense.participants.length || [...included].some(p => !people.includes(p))) throw Error('分摊名单存在无效或重复成员。');
    const base = Math.floor(expense.cents/included.size), extra = expense.cents%included.size;
    return people.filter(p => included.has(p)).map((name,i) => ({name,cents:base+(i<extra ? 1 : 0)}));
  }
  function settle(people, expenses) {
    if (!Array.isArray(people) || people.some(p => typeof p !== 'string' || !p.trim() || p !== p.trim()) || new Set(people).size !== people.length) throw Error('成员姓名应非空且互不相同。');
    const accounts = new Map(people.map(name => [name,{name, paid:0, share:0, net:0}]));
    let total = 0;
    const items = expenses.map(e => {
      const shares = amounts(people,e);
      total += e.cents;
      if (!Number.isSafeInteger(total)) throw Error('账本总额超出可计算范围。');
      accounts.get(e.payer).paid += e.cents;
      shares.forEach(s => { accounts.get(s.name).share += s.cents; });
      return {...e, shares};
    });
    const balances = [...accounts.values()];
    balances.forEach(x => { x.net = x.paid - x.share; });
    const rank = values => values.map(a => ({name:a.name, left:Math.abs(a.net)})).sort((a,b) => b.left-a.left);
    const debt = rank(balances.filter(a => a.net < 0)), credit = rank(balances.filter(a => a.net > 0));
    const transfers = [];
    let i = 0, j = 0;
    while (i < debt.length && j < credit.length) {
      const amount = Math.min(debt[i].left, credit[j].left);
      transfers.push({from:debt[i].name,to:credit[j].name,cents:amount});
      debt[i].left -= amount; credit[j].left -= amount;
      if (!debt[i].left) i++;
      if (!credit[j].left) j++;
    }
    return {total,items,balances,transfers};
  }
  function report(result) {
    const lines = ['SplitTab 多人分账',`共 ${result.items.length} 笔 · 合计 ${money(result.total)}`,'','转账清单'];
    for (const t of result.transfers) lines.push(`${t.from} 转给 ${t.to} ${money(t.cents)}`);
    if (!result.transfers.length) lines.push('账目已平，无需转账。');
    lines.push('','成员账目');
    for (const b of result.balances) lines.push(`${b.name}　垫付 ${money(b.paid)}　分摊 ${money(b.share)}`);
    lines.push('','逐笔明细');
    for (const e of result.items) {
      lines.push(`${e.title}　${e.payer} 垫付 ${money(e.cents)}`);
      lines.push('  ' + e.shares.map(s => `${s.name} ${money(s.cents)}`).join('、'));
    }
    return lines.join('\n') + '\n';
  }
  const example = {people:['小林','阿禾','小川'],expenses:[
    {id:'demo-dinner',title:'晚饭',cents:12000,payer:'小林',participants:['小林','阿禾','小川']},
    {id:'demo-ticket',title:'展览门票',cents:4500,payer:'阿禾',participants:['小林','阿禾','小川']},
    {id:'demo-taxi',title:'返程打车',cents:3000,payer:'小川',participants:['阿禾','小川']}
  ]};
  return {cents,money,amounts,settle,report,example};
})();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.SplitTab = api;
})();
