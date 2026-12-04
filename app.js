(function () {
  'use strict';
  const L = window.Ledger;
  const $ = id => document.getElementById(id);
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const won = value => `${Math.round(value).toLocaleString('ko-KR')}원`;
  const TODAY = '2026-12-04', STORAGE = 'moa-ledger-draft-v1';
  const paths = {
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h.01m4 0h.01m4 0h.01"/>',
    wallet:'<path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14v10H6a3 3 0 0 1-3-3V7"/><path d="M20 12h-5v5h5m-3-2.5h.01"/>',
    settings:'<path d="m9 3-1 3-3 1v4l-2 1 2 3v3l4 1 1 2h4l1-2 4-1v-3l2-3-2-1V7l-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
    spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
    'arrow-up-right':'<path d="M6 18 18 6H7m11 0v11"/>',
    'chevron-left':'<path d="m14 6-6 6 6 6"/>',
    'chevron-right':'<path d="m10 6 6 6-6 6"/>',
    search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off':'<path d="m3 3 18 18M10 5a12 12 0 0 1 12 7 15 15 0 0 1-3 4M6 6a19 19 0 0 0-4 6s4 7 10 7a12 12 0 0 0 4-1m-6-8a3 3 0 0 0 4 4"/>',
    sliders:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    x:'<path d="m6 6 12 12M6 18 18 6"/>',
    food:'<path d="M5 3v7m3-7v7M3 3v5a3 3 0 0 0 6 0V3M6 11v10M17 3c-3 3-3 8 0 8h2V3h-2Zm2 8v10"/>',
    coffee:'<path d="M4 8h12v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm12 1h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2"/>',
    bag:'<path d="M4 7h16l-1 14H5L4 7Zm4 1V6a4 4 0 0 1 8 0v2"/>',
    bus:'<rect x="5" y="3" width="14" height="16" rx="3"/><path d="M5 11h14M8 15h.01m8 0h.01M8 19v2m8-2v2M9 6h6"/>',
    home:'<path d="m3 10 9-7 9 7v11h-7v-7h-4v7H3V10Z"/>',
    play:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3V9Z"/>',
    heart:'<path d="M12 21 4 13C-2 5 8 0 12 7c4-7 14-2 8 6l-8 8Z"/>',
    book:'<path d="M12 5v16M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2V4Z"/>',
    income:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    transfer:'<path d="M3 7h17m-5-5 5 5-5 5M21 17H4m5-5-5 5 5 5"/>',
    refund:'<path d="M4 10a8 8 0 1 1 1 8M4 3v7h7"/>',
    dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.dots}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); el.removeAttribute('data-icon'); });
  let storageProblem = false, toastTimer, opener;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE) || '{}') || {}; } catch (_) { storageProblem = true; }
  const state = { month:'2026-12', account:'all', day:null, type:'all', query:'', view:'calendar', overrides:L.safeOverrides(saved.overrides),
    hideBalances: saved.hideBalances === true, showMovements:saved.showMovements === true };
  function rows() { return L.applyOverrides(window.DEMO_ROWS, state.overrides); }
  function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4200); }
  function persist() {
    try { localStorage.setItem(STORAGE, JSON.stringify({overrides:state.overrides, hideBalances:state.hideBalances, showMovements:state.showMovements})); storageProblem = false; return true; }
    catch (_) { storageProblem = true; toast('브라우저 저장 공간을 사용할 수 없어 이번 화면에만 반영했어요.'); return false; }
  }
  const categoryVisual = {
    '식비':['food','#fff1e5','#d8a065'], '카페·간식':['coffee','#f6eee9','#b6957c'], '쇼핑':['bag','#f0edff','#a190d6'],
    '교통':['bus','#eaf3fc','#85acd3'], '생활':['bag','#edf3f8','#87a3b9'], '주거·통신':['home','#eaf4f0','#80ad97'],
    '구독':['play','#f4edfa','#aa8db9'], '의료·건강':['heart','#fceef0','#cb8c98'], '문화·여가':['book','#f8f0e5','#bba37e'],
    '급여':['income','#edf4ff','#75a6ee'], '금융수입':['income','#edf4ff','#75a6ee']
  };
  function visual(row) {
    if (L.isMovement(row)) return ['transfer','#f1f3f7','#a2adbc'];
    if (row.kind === 'refund') return ['refund','#eaf6f1','#80b6a3'];
    return categoryVisual[row.category] || ['dots','#f1f3f7','#a2adbc'];
  }
  function monthScope() { return L.filter(rows(), {month:state.month, account:state.account, showMovements:true}); }
  function compact(value) {
    const n = Math.abs(value);
    return n >= 100000 ? `${Number((n / 10000).toFixed(1))}만` : n.toLocaleString('ko-KR');
  }
  function signed(row) { return `${row.direction === 'in' ? '+' : '−'}${won(row.amount)}`; }
  function renderSummary() {
    const sums = L.aggregate(monthScope());
    const month = Number(state.month.slice(5));
    $('expense-label').textContent = `${month}월 쓴 돈`;
    $('expense-total').textContent = won(sums.expense);
    $('income-total').textContent = won(sums.income);
    $('net-total').textContent = `${sums.net > 0 ? '+' : ''}${won(sums.net)}`;
    $('month-label').textContent = `${state.month.slice(0,4)}년 ${month}월`;
  }
  function renderChips() {
    $('account-chips').innerHTML = [{id:'all',name:'전체 계좌·카드'}, ...L.ACCOUNTS].map(a => `<button class="account-chip ${state.account === a.id ? 'active' : ''}" data-account="${a.id}" aria-pressed="${state.account === a.id}" ${a.color ? `style="--account-color:${a.color}"` : ''}>${a.color ? '<span class="chip-dot"></span>' : ''}${a.name}</button>`).join('');
  }
  function renderCalendar() {
    $('calendar-wrap').hidden = state.view !== 'calendar';
    $('calendar-view').classList.toggle('selected',state.view === 'calendar');
    $('list-view').classList.toggle('selected',state.view === 'list');
    $('calendar-view').setAttribute('aria-pressed',String(state.view === 'calendar'));
    $('list-view').setAttribute('aria-pressed',String(state.view === 'list'));
    const scoped = monthScope(), start = L.dayOfWeek(`${state.month}-01`), count = L.daysInMonth(state.month);
    let html = '<span class="day-empty" aria-hidden="true"></span>'.repeat(start);
    for (let day = 1; day <= count; day++) {
      const date = `${state.month}-${String(day).padStart(2,'0')}`, dow = (start + day - 1) % 7;
      const sum = L.aggregate(scoped.filter(r => r.date === date));
      const label = `${state.month.slice(0,4)}년 ${Number(state.month.slice(5))}월 ${day}일, 수입 ${won(sum.income)}, 순지출 ${won(sum.expense)}`;
      html += `<button class="calendar-day ${dow===0?'sunday':dow===6?'saturday':''} ${date===TODAY?'today':''} ${date>TODAY?'future':''} ${date===state.day?'selected':''}" data-day="${date}" aria-label="${label}" aria-pressed="${date===state.day}" ${date===TODAY?'aria-current="date"':''}><span class="day-number">${day}</span>${sum.income?`<span class="day-income" title="수입 ${won(sum.income)}">+${compact(sum.income)}</span>`:''}${sum.expense?`<span class="day-expense ${sum.expense<0?'day-refund':''}" title="순지출 ${won(sum.expense)}">${sum.expense<0?'+':'−'}${compact(sum.expense)}</span>`:''}</button>`;
    }
    $('calendar').innerHTML = html;
  }
  function renderList() {
    const filtered = L.filter(rows(), {...state});
    $('list-title').textContent = state.day ? `${Number(state.day.slice(5,7))}월 ${Number(state.day.slice(8))}일 내역` : `${Number(state.month.slice(5))}월 전체 내역`;
    $('transaction-count').textContent = filtered.length;
    $('clear-day').hidden = !state.day;
    const descriptions = [];
    if (state.account !== 'all') descriptions.push(L.ACCOUNTS.find(a=>a.id === state.account).name);
    if (state.query.trim()) descriptions.push(`“${state.query.trim()}” 검색`);
    if (state.type !== 'all') descriptions.push(state.type === 'income' ? '수입만' : '지출·취소만');
    $('active-filter').hidden = !descriptions.length;
    $('active-filter').textContent = `${descriptions.join(' · ')} · 달력과 월 요약은 선택한 계좌의 월 전체 기준이에요`;
    if (!filtered.length) {
      $('transaction-list').innerHTML = `<div class="empty-state">${icon('calendar')}<h3>${state.day ? '이날의 내역이 없어요' : '해당하는 내역이 없어요'}</h3><p>${state.month > '2026-12' || state.month < '2026-11' ? '샘플은 2026년 11월과 12월에 준비되어 있어요.' : '다른 날짜나 계좌를 선택하거나 검색 조건을 바꿔보세요.'}</p><button id="reset-filters">필터 지우기</button></div>`;
      return;
    }
    const dates = [...new Set(filtered.map(r=>r.date))];
    $('transaction-list').innerHTML = dates.map(date => {
      const group = filtered.filter(r=>r.date === date), sum=L.aggregate(group);
      const dateLabel = `${Number(date.slice(5,7))}월 ${Number(date.slice(8))}일 ${'일월화수목금토'[L.dayOfWeek(date)]}요일`;
      return `<section class="date-group"><div class="date-heading"><h3>${dateLabel}</h3><span>${sum.income?`수입 ${won(sum.income)}${sum.expense?' · ':''}`:''}${sum.expense?`지출 ${won(sum.expense)}`:!sum.income?'이체·납부':''}</span></div>${group.map(row => {
        const [symbol,bg,fg] = visual(row), account = L.ACCOUNTS.find(a=>a.id === row.account);
        const amountClass = row.kind === 'income' ? 'amount-income' : row.kind === 'refund' ? 'amount-refund' : L.isMovement(row) ? 'amount-movement' : '';
        const kindLabel = row.kind === 'refund' ? '결제 취소' : row.kind === 'settlement' ? '카드대금 · 소비 제외' : row.kind === 'transfer' ? '내 계좌 이체 · 집계 제외' : row.category;
        return `<button class="transaction" data-transaction="${row.id}" aria-label="${escape(row.merchant)}, ${won(row.amount)}, ${account.name}, 상세 내역"><span class="transaction-symbol" style="--tile-bg:${bg};--tile-fg:${fg}">${icon(symbol)}</span><span class="transaction-description"><span class="merchant">${escape(row.merchant)}</span><span class="transaction-meta"><span>${account.name}</span><i></i><span>${escape(kindLabel)}</span><i class="time-meta"></i><span class="time-meta">${row.time}</span>${row.memo?'<span title="메모 있음"> · 메모</span>':''}</span></span><span class="transaction-amount ${amountClass}">${signed(row)}${L.isMovement(row)?'<small>소비 미포함</small>':''}</span></button>`;
      }).join('')}</section>`;
    }).join('');
  }
  function renderAssets() {
    $('cash-total').textContent = state.hideBalances ? '••••••원' : won(L.ACCOUNTS.filter(a=>a.type==='bank').reduce((s,a)=>s+a.balance,0));
    $('account-list').innerHTML = L.ACCOUNTS.filter(a=>a.type==='bank').map(a=>`<button class="account-row" data-select-account="${a.id}" aria-label="${a.name} 거래 내역 보기"><span class="institution" style="--account-color:${a.color}">${a.mark}</span><div><strong>${a.name}</strong><small>${a.detail}</small></div><b>${state.hideBalances?'•••••원':won(a.balance)}</b></button>`).join('');
    // Fictional carried debt on 2026-11-01, independent of bank cash balances.
    const openingCardDebt = 320000;
    const charges = rows().filter(r=>r.account==='card').reduce((s,r)=>s+L.expenseEffect(r),0);
    const paid = rows().filter(r=>r.kind==='settlement').reduce((s,r)=>s+r.amount,0);
    $('credit-due').textContent = state.hideBalances ? '•••••원' : won(openingCardDebt+charges-paid);
    $('balance-toggle').innerHTML = icon(state.hideBalances?'eye-off':'eye');
    $('balance-toggle').setAttribute('aria-label',state.hideBalances?'잔액 표시':'잔액 숨기기');
    $('hide-balances').checked = state.hideBalances;
    $('show-movements').checked = state.showMovements;
  }
  function renderCategories() {
    const buckets = {};
    monthScope().forEach(row=>{ buckets[row.category]=(buckets[row.category]||0)+L.expenseEffect(row); });
    const sorted=Object.entries(buckets).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,4), max=sorted[0]?.[1]||1;
    $('category-period').textContent = `${Number(state.month.slice(5))}월`;
    $('category-list').innerHTML = sorted.length ? sorted.map(([category,amount],i)=>`<button class="category-row" data-category="${escape(category)}"><div><span>${escape(category)}</span><strong>${won(amount)}</strong></div><div class="category-track"><div style="--bar-width:${amount/max*100}%;--bar-color:${['#8bb7f7','#a5c5f3','#b7ccea','#c5d6ee'][i]}"></div></div></button>`).join('') : '<p class="muted small-text" style="padding:20px 0">아직 지출 내역이 없어요.</p>';
  }
  function render() { renderSummary();renderChips();renderCalendar();renderList();renderAssets();renderCategories(); }
  function scrollTo(el) { el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}); }
  function selectAccount(id) { state.account=id;state.day=null;render(); }
  function openModal(id) { opener=document.activeElement;$(id).showModal(); }
  document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click',()=>button.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.addEventListener('close',()=>{ if(opener && document.contains(opener)) opener.focus({preventScroll:true}); });
    dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
  });
  $('account-chips').addEventListener('click',event=>{const button=event.target.closest('[data-account]');if(button)selectAccount(button.dataset.account);});
  $('account-list').addEventListener('click',event=>{const button=event.target.closest('[data-select-account]');if(button){selectAccount(button.dataset.selectAccount);scrollTo(document.querySelector('.ledger-panel'));}});
  $('calendar').addEventListener('click',event=>{const button=event.target.closest('[data-day]');if(button){state.day=state.day===button.dataset.day?null:button.dataset.day;renderCalendar();renderList();}});
  $('clear-day').addEventListener('click',()=>{state.day=null;renderCalendar();renderList();});
  $('prev-month').addEventListener('click',()=>{state.month=L.moveMonth(state.month,-1);state.day=null;render();});
  $('next-month').addEventListener('click',()=>{state.month=L.moveMonth(state.month,1);state.day=null;render();});
  function setView(view){state.view=view;renderCalendar();}
  $('calendar-view').addEventListener('click',()=>setView('calendar'));
  $('list-view').addEventListener('click',()=>setView('list'));
  document.querySelectorAll('[data-type]').forEach(button=>button.addEventListener('click',()=>{
    state.type=button.dataset.type;
    document.querySelectorAll('[data-type]').forEach(b=>{b.classList.toggle('selected',b.dataset.type===state.type);b.setAttribute('aria-pressed',String(b.dataset.type===state.type));});
    renderList();
  }));
  $('search-input').addEventListener('input',event=>{state.query=event.target.value;renderList();});
  function resetFilters(){state.account='all';state.day=null;state.type='all';state.query='';$('search-input').value='';document.querySelectorAll('[data-type]').forEach(b=>{b.classList.toggle('selected',b.dataset.type==='all');b.setAttribute('aria-pressed',String(b.dataset.type==='all'));});render();}
  $('transaction-list').addEventListener('click',event=>{
    if(event.target.closest('#reset-filters')){resetFilters();return;}
    const button=event.target.closest('[data-transaction]');if(!button)return;
    const row=rows().find(r=>r.id===button.dataset.transaction), account=L.ACCOUNTS.find(a=>a.id===row.account);
    $('detail-form').dataset.id=row.id;
    $('detail-summary').innerHTML=`<span class="detail-merchant">${escape(row.merchant)}</span><strong class="detail-amount ${row.kind==='income'?'amount-income':row.kind==='refund'?'amount-refund':''}">${signed(row)}</strong>`;
    $('detail-metadata').innerHTML=`<span>거래 일시</span><b>${row.date.replaceAll('-','.')} ${row.time}</b><span>사용 계좌·카드</span><b>${account.name}${account.type==='credit'?' · 신용카드':''}</b><span>데이터 출처</span><b>직접 만든 샘플 내역</b>`;
    $('detail-category').innerHTML=L.CATEGORIES.map(c=>`<option ${c===row.category?'selected':''}>${c}</option>`).join('');
    $('detail-memo').value=row.memo;
    $('detail-note').textContent=L.isMovement(row)?'계좌 이체·카드대금은 카테고리를 바꾸어도 소비 합계에서 제외돼요.':row.kind==='refund'?'이 취소액은 취소가 기록된 달의 순지출에서 차감돼요. 실제 은행 환급 여부를 의미하지 않아요.':row.account==='card'?'카드 사용 시 지출로 잡고, 우체국에서 카드대금을 낼 때는 다시 지출로 잡지 않아요.':'카테고리와 메모를 내 방식대로 수정해 보세요.';
    openModal('detail-dialog');
  });
  $('detail-form').addEventListener('submit',event=>{
    event.preventDefault();const id=event.currentTarget.dataset.id;
    state.overrides[id]={category:$('detail-category').value,memo:$('detail-memo').value.slice(0,300)};
    const stored=persist();$('detail-dialog').close();render();
    if(stored)toast('카테고리와 메모를 이 브라우저에 저장했어요.');
  });
  $('category-list').addEventListener('click',event=>{const button=event.target.closest('[data-category]');if(button){state.query=button.dataset.category;$('search-input').value=state.query;state.day=null;renderCalendar();renderList();scrollTo($('list-title'));}});
  ['settings-button','nav-settings','mobile-settings','customize-button'].forEach(id=>$(id).addEventListener('click',()=>openModal('settings-dialog')));
  ['help-button','demo-info'].forEach(id=>$(id).addEventListener('click',()=>openModal('info-dialog')));
  ['nav-accounts','mobile-accounts'].forEach(id=>$(id).addEventListener('click',()=>{scrollTo($('assets-panel'));$('assets-panel').focus({preventScroll:true});}));
  ['nav-calendar','mobile-calendar','back-top'].forEach(id=>$(id).addEventListener('click',()=>{state.view='calendar';renderCalendar();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}));
  function setHide(value){state.hideBalances=value;persist();renderAssets();}
  $('balance-toggle').addEventListener('click',()=>setHide(!state.hideBalances));
  $('hide-balances').addEventListener('change',event=>setHide(event.target.checked));
  $('show-movements').addEventListener('change',event=>{state.showMovements=event.target.checked;persist();renderList();});
  $('reset-demo').addEventListener('click',()=>{
    if(!window.confirm('이 샘플에서 수정한 카테고리·메모·화면 설정을 초기화할까요?'))return;
    state.overrides={};state.hideBalances=false;state.showMovements=false;const stored=persist();resetFilters();$('settings-dialog').close();if(stored)toast('샘플 설정과 메모를 처음 상태로 되돌렸어요.');
  });
  render();
  if(storageProblem)toast('저장 공간을 사용할 수 없어 수정 내용은 이번 화면에만 유지돼요.');
})();
