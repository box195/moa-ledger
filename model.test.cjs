const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const L = require('./model.js');
const scope = {window:{}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'data.js'),'utf8'),scope);
const rows = Array.from(scope.window.DEMO_ROWS, r=>({...r}));
test('credit purchases, refunds and bill payment count spending exactly once',()=>{
  const fixture=[
    {kind:'income',account:'post',amount:100000,direction:'in'},
    {kind:'expense',account:'card',amount:50000,direction:'out'},
    {kind:'refund',account:'card',amount:10000,direction:'in'},
    {kind:'settlement',account:'post',amount:40000,direction:'out'}
  ];
  assert.deepEqual(L.aggregate(fixture),{income:100000,expense:40000,net:60000,cashIn:100000,cashOut:40000});
});
test('own-account transfer does not generate income or spending',()=>{
  const totals=L.aggregate([{kind:'transfer',account:'post',amount:300000,direction:'out'},{kind:'transfer',account:'woori',amount:300000,direction:'in'}]);
  assert.equal(totals.income,0);assert.equal(totals.expense,0);assert.equal(totals.cashIn,totals.cashOut);
});
test('month navigation crosses year boundaries and leap month',()=>{
  assert.equal(L.moveMonth('2026-12',1),'2027-01');assert.equal(L.moveMonth('2026-01',-1),'2025-12');
  assert.equal(L.daysInMonth('2028-02'),29);assert.equal(L.daysInMonth('2026-02'),28);
  assert.equal(L.dayOfWeek('2026-12-01'),2);assert.equal(L.dayOfWeek('2026-11-01'),0);
});
test('December synthetic fixture has independently checked totals',()=>{
  const month=L.filter(rows,{month:'2026-12',showMovements:true});
  const totals=L.aggregate(month);
  const independentlySummedSpending=18500+3500+6800+42800+10900+1500+63840+5300+55000+19800+11500+17000-29900;
  assert.equal(independentlySummedSpending,226540);
  assert.equal(month.length,18);assert.equal(totals.income,3202340);assert.equal(totals.expense,independentlySummedSpending);
  assert.equal(totals.net,2975800);
});
test('calendar day and account scopes agree with list',()=>{
  const day=L.filter(rows,{month:'2026-12',day:'2026-12-04'});
  assert.equal(day.length,4);assert.equal(L.aggregate(day).expense,28800);assert.equal(L.aggregate(day).income,2340);
  const card=L.filter(rows,{month:'2026-12',account:'card'});
  assert.ok(card.every(r=>r.account==='card'));assert.equal(L.aggregate(card).expense,18500+42800+10900+63840+19800+11500+17000-29900);
});
test('movement visibility changes list, never monthly totals',()=>{
  const hidden=L.filter(rows,{month:'2026-12'}), shown=L.filter(rows,{month:'2026-12',showMovements:true});
  assert.equal(shown.length-hidden.length,3);
  assert.equal(L.aggregate(hidden).income,L.aggregate(shown).income);
  assert.equal(L.aggregate(hidden).expense,L.aggregate(shown).expense);
});
test('search finds memo/category/merchant and type includes refunds',()=>{
  const custom=L.applyOverrides(rows,{'demo-1':{category:'기타',memo:'메모검색시험'}});
  assert.equal(L.filter(custom,{month:'2026-12',query:'메모검색시험'})[0].id,'demo-1');
  assert.ok(L.filter(rows,{month:'2026-12',type:'expense'}).some(r=>r.kind==='refund'));
  assert.ok(L.filter(rows,{month:'2026-12',type:'income'}).every(r=>r.kind==='income'));
});
test('untrusted persisted edits cannot change amount, kind, account or IDs',()=>{
  const edited=L.applyOverrides(rows,{'demo-1':{amount:999999999,kind:'income',account:'woori',category:'식비',memo:'안전한 메모'}});
  assert.equal(edited[0].amount,rows[0].amount);assert.equal(edited[0].kind,rows[0].kind);assert.equal(edited[0].account,rows[0].account);
  assert.equal(edited[0].memo,'안전한 메모');assert.equal(rows[0].memo,'금요일 저녁');
  assert.deepEqual(L.safeOverrides(null),{});assert.deepEqual(L.safeOverrides([]),{});
  assert.deepEqual(L.safeOverrides({'demo-1':{category:'없는 분류',memo:123}}),{'demo-1':{}});
});
test('persisted memo length is bounded and round trips as text',()=>{
  const clean=L.safeOverrides({'demo-1':{memo:'가'.repeat(500),category:'생활'}});
  assert.equal(clean['demo-1'].memo.length,300);
  assert.deepEqual(L.safeOverrides(JSON.parse(JSON.stringify(clean))),clean);
});
test('empty dates and missing month return empty lists, not invented transactions',()=>{
  assert.equal(L.filter(rows,{month:'2027-01'}).length,0);
  assert.equal(L.filter(rows,{month:'2026-12',day:'2026-12-31'}).length,0);
});
test('sample fixture has unique stable IDs and integer KRW; no future posted rows',()=>{
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.ok(rows.every(r=>Number.isSafeInteger(r.amount)&&r.amount>=0));
  assert.ok(rows.every(r=>r.date<='2026-12-04'));
  assert.ok(rows.every(r=>L.ACCOUNTS.some(a=>a.id===r.account)));
});
