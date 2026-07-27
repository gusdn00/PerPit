const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

export const PROFILE = {
  name: '천현우',
  user_id: 'hyeondemo',
  email: 'esder100093@gmail.com',
};

export const BALANCE = 128;

/* Shape matches GET /create_sheets/mysheets exactly — the route returns only
 * sid, name, link and instrument. Do not add created_at or difficulty here:
 * the demo would then show fields the real server never sends. */
export const SHEETS = [
  { sid: 's1', name: '월광 소나타 3악장', instrument: 1, link: '#' },
  { sid: 's2', name: '블루 보사 즉흥연주', instrument: 2, link: '#' },
  { sid: 's3', name: '반짝반짝 작은 별 변주곡', instrument: 1, link: '#' },
  { sid: 's4', name: 'Autumn Leaves', instrument: 1, link: '#' },
  { sid: 's5', name: '캐논 변주곡', instrument: 2, link: '#' },
  { sid: 's6', name: 'Someone Like You', instrument: 1, link: '#' },
];

export const HISTORY = [
  { id: 'h1', description: '토큰 30개 충전', amount: 30, created_at: daysAgo(1) },
  { id: 'h2', description: '악보 생성 · 월광 소나타 3악장', amount: -3, created_at: daysAgo(1) },
  { id: 'h3', description: '악보 생성 · 블루 보사 즉흥연주', amount: -3, created_at: daysAgo(4) },
  { id: 'h4', description: '토큰 50개 충전', amount: 50, created_at: daysAgo(12) },
  { id: 'h5', description: '악보 생성 · Autumn Leaves', amount: -3, created_at: daysAgo(15) },
];

export const sheetBySid = (sid) => SHEETS.find((s) => s.sid === sid) ?? SHEETS[0];
