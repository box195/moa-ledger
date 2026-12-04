/* Every row and balance in this file is fictional. No financial API is used. */
(function () {
  'use strict';
  const rows = [];
  function add(date, time, account, kind, merchant, amount, category, memo = '', extra = {}) {
    rows.push({ id: `demo-${rows.length + 1}`, date, time, account, kind, merchant, amount, category, memo,
      direction: kind === 'income' || kind === 'refund' ? 'in' : 'out', ...extra });
  }
  add('2026-12-04', '19:24', 'card', 'expense', '동네 식탁', 18500, '식비', '금요일 저녁');
  add('2026-12-04', '15:10', 'toss', 'expense', '메가MGC커피', 3500, '카페·간식');
  add('2026-12-04', '12:36', 'post', 'expense', 'GS25', 6800, '생활');
  add('2026-12-04', '09:00', 'toss', 'income', '토스뱅크 이자', 2340, '금융수입');
  add('2026-12-03', '20:42', 'card', 'expense', '쿠팡', 42800, '쇼핑', '생활용품');
  add('2026-12-03', '18:00', 'post', 'transfer', '우리은행으로 이체', 300000, '기타', '내 통장 사이의 이동 · 소비 제외', {pair: 'own-dec', direction: 'out'});
  add('2026-12-03', '18:00', 'woori', 'transfer', '우체국에서 입금', 300000, '기타', '내 통장 사이의 이동 · 수입 제외', {pair: 'own-dec', direction: 'in'});
  add('2026-12-03', '12:15', 'card', 'expense', '샐러디', 10900, '식비');
  add('2026-12-03', '08:42', 'toss', 'expense', '서울시 버스', 1500, '교통');
  add('2026-12-02', '21:30', 'card', 'refund', '무신사 결제 취소', 29900, '쇼핑', '지난달 구매 일부 취소 · 이번 달 순지출에서 차감', {original: 'demo-24'});
  add('2026-12-02', '18:35', 'card', 'expense', '이마트', 63840, '생활');
  add('2026-12-02', '14:00', 'post', 'settlement', '우리카드 대금 납부', 486200, '기타', '이전 청구분 납부 · 소비 중복 제외');
  add('2026-12-02', '09:18', 'toss', 'expense', '스타벅스', 5300, '카페·간식');
  add('2026-12-01', '20:00', 'post', 'expense', 'KT 통신요금', 55000, '주거·통신');
  add('2026-12-01', '18:12', 'card', 'expense', '교보문고', 19800, '문화·여가');
  add('2026-12-01', '12:10', 'card', 'expense', '본죽&비빔밥', 11500, '식비');
  add('2026-12-01', '10:00', 'woori', 'income', '12월 급여', 3200000, '급여', '이번 달도 수고했어요');
  add('2026-12-01', '07:00', 'card', 'expense', '넷플릭스', 17000, '구독');
  const november = [
    [30,'18:22','card','expense','배달의민족',24600,'식비'],
    [29,'14:10','toss','expense','올리브영',31800,'쇼핑'],
    [28,'12:31','post','expense','동네 약국',7500,'의료·건강'],
    [27,'19:40','card','expense','CGV',15000,'문화·여가'],
    [26,'11:00','woori','income','11월 급여',3200000,'급여'],
    [25,'20:20','card','expense','무신사',79800,'쇼핑'],
    [24,'08:50','toss','expense','메가MGC커피',3500,'카페·간식'],
    [23,'12:10','card','expense','한솥도시락',8900,'식비'],
    [22,'16:30','post','expense','다이소',12000,'생활'],
    [20,'18:12','card','expense','이마트',58200,'생활'],
    [19,'09:20','toss','expense','서울시 버스',1500,'교통'],
    [18,'12:42','card','expense','동네 식탁',11000,'식비'],
    [16,'15:00','post','expense','동네 미용실',22000,'생활'],
    [15,'07:00','card','expense','유튜브 프리미엄',14900,'구독'],
    [13,'13:25','toss','expense','스타벅스',5300,'카페·간식'],
    [12,'19:30','card','expense','교보문고',24800,'문화·여가'],
    [10,'12:12','card','expense','샐러디',10900,'식비'],
    [9,'20:00','post','expense','KT 통신요금',55000,'주거·통신'],
    [7,'19:50','card','expense','동네 식탁',32000,'식비'],
    [5,'14:12','toss','expense','GS25',4800,'생활'],
    [3,'21:30','card','expense','쿠팡',34800,'쇼핑'],
    [2,'09:00','toss','income','토스뱅크 이자',2150,'금융수입'],
    [1,'07:00','card','expense','넷플릭스',17000,'구독']
  ];
  november.forEach(([day,...rest]) => add(`2026-11-${String(day).padStart(2,'0')}`, ...rest));
  window.DEMO_ROWS = Object.freeze(rows.map(Object.freeze));
})();
