(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Ledger = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const CATEGORIES = ['식비', '카페·간식', '쇼핑', '교통', '생활', '주거·통신', '구독', '의료·건강', '문화·여가', '급여', '금융수입', '기타'];
  const ACCOUNTS = [
    { id: 'post', name: '우체국', detail: '생활비 통장', mark: '우', color: '#ed7528', balance: 1848620, type: 'bank' },
    { id: 'woori', name: '우리은행', detail: '급여 통장', mark: 'W', color: '#1688d4', balance: 4265000, type: 'bank' },
    { id: 'toss', name: '토스뱅크', detail: '토스뱅크 통장', mark: 't', color: '#3868ef', balance: 782340, type: 'bank' },
    { id: 'card', name: '우리카드', detail: '신용 · 우체국에서 결제', mark: 'W', color: '#2263b0', type: 'credit' }
  ];
  function moveMonth(value, delta) {
    const [year, month] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }
  function daysInMonth(value) {
    const [year, month] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }
  function dayOfWeek(value) {
    return new Date(`${value}T12:00:00+09:00`).getUTCDay();
  }
  function expenseEffect(row) { return row.kind === 'expense' ? row.amount : row.kind === 'refund' ? -row.amount : 0; }
  function incomeEffect(row) { return row.kind === 'income' ? row.amount : 0; }
  function isMovement(row) { return row.kind === 'transfer' || row.kind === 'settlement'; }
  function aggregate(rows) {
    let income = 0, expense = 0, cashIn = 0, cashOut = 0;
    rows.forEach(row => {
      income += incomeEffect(row); expense += expenseEffect(row);
      if (row.account !== 'card') {
        if (row.direction === 'in') cashIn += row.amount;
        else if (row.direction === 'out') cashOut += row.amount;
      }
    });
    return { income, expense, net: income - expense, cashIn, cashOut };
  }
  function filter(rows, opts = {}) {
    const query = (opts.query || '').trim().toLocaleLowerCase('ko');
    return rows.filter(row => {
      if (opts.month && row.date.slice(0, 7) !== opts.month) return false;
      if (opts.account && opts.account !== 'all' && row.account !== opts.account) return false;
      if (opts.day && row.date !== opts.day) return false;
      if (!opts.showMovements && isMovement(row)) return false;
      if (opts.type === 'income' && row.kind !== 'income') return false;
      if (opts.type === 'expense' && row.kind !== 'expense' && row.kind !== 'refund') return false;
      if (query && ![row.merchant, row.memo, row.category, ACCOUNTS.find(a => a.id === row.account)?.name].join(' ').toLocaleLowerCase('ko').includes(query)) return false;
      return true;
    }).sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`) || a.id.localeCompare(b.id));
  }
  function safeOverrides(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const clean = {};
    Object.entries(value).forEach(([id, row]) => {
      if (!/^demo-\d+$/.test(id) || !row || typeof row !== 'object') return;
      clean[id] = {};
      if (CATEGORIES.includes(row.category)) clean[id].category = row.category;
      if (typeof row.memo === 'string') clean[id].memo = row.memo.slice(0, 300);
    });
    return clean;
  }
  function applyOverrides(rows, overrides) {
    const clean = safeOverrides(overrides);
    return rows.map(row => ({ ...row, ...(clean[row.id] || {}) }));
  }
  return { CATEGORIES, ACCOUNTS, moveMonth, daysInMonth, dayOfWeek, expenseEffect, incomeEffect, isMovement, aggregate, filter, safeOverrides, applyOverrides };
});
