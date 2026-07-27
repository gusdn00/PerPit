import React, { useEffect, useState } from 'react';
import { PiCoins } from 'react-icons/pi';
import { Button, Spinner } from '../../shared/ui';
import useSession from '../../shared/hooks/useSession';
import useToast from '../../shared/hooks/useToast';
import { SHEET_COST } from '../../shared/lib/sheetOptions';
import axiosInstance from '../../axiosInstance';
import './billing.css';

const PACKAGES = [
  { id: 1, tokens: 10, price: 1000, tag: null },
  { id: 2, tokens: 30, price: 2500, tag: '가장 인기' },
  { id: 3, tokens: 50, price: 4000, tag: null },
];

/* The history endpoint has been observed returning five different shapes. */
function readHistory(raw) {
  if (Array.isArray(raw)) return raw;
  return raw?.data ?? raw?.history ?? raw?.items ?? raw?.transactions ?? [];
}

function amountOf(item) {
  return item.amount ?? item.quantity ?? item.token_amount ?? 0;
}

export default function BillingPage() {
  const { balance } = useSession();
  const toast = useToast();
  const [history, setHistory] = useState(null);
  const [selected, setSelected] = useState(PACKAGES[1]);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    axiosInstance.get('/payment/history')
      .then((res) => setHistory(readHistory(res.data)))
      .catch(() => setHistory([]));
  }, []);

  const pay = async () => {
    setPaying(true);
    try {
      const res = await axiosInstance.post('/payment/ready', {
        item_name: `토큰 ${selected.tokens}개 충전`,
        quantity: selected.tokens,
      });
      const { next_redirect_pc_url, partner_order_id } = res.data;
      if (!next_redirect_pc_url) throw new Error('no redirect');
      localStorage.setItem('payment_order_id', partner_order_id);
      window.location.href = next_redirect_pc_url;
    } catch {
      toast.error('결제 준비 중 오류가 발생했습니다.');
      setPaying(false);
    }
  };

  return (
    <div className="pp-container pp-billing">
      <h1 className="pp-billing__title">토큰 충전</h1>

      <div className="pp-billing__balance">
        <PiCoins style={{ fontSize: 22, color: 'var(--c-accent)' }} aria-hidden="true" />
        <span className="pp-billing__balance-label">현재 잔액</span>
        <span className="pp-billing__balance-value">
          {balance === null ? '—' : balance}
        </span>
      </div>

      <p className="pp-billing__hint">
        악보 <span className="pp-num">1</span>장을 만들 때 <span className="pp-num">{SHEET_COST}</span>토큰이 들어요.
      </p>

      <div className="pp-packages">
        {PACKAGES.map((pkg) => (
          <button
            key={pkg.id}
            type="button"
            className={`pp-package ${selected?.id === pkg.id ? 'is-selected' : ''}`}
            onClick={() => setSelected(pkg)}
            aria-pressed={selected?.id === pkg.id}
          >
            {pkg.tag && <span className="pp-package__tag">{pkg.tag}</span>}
            <p className="pp-package__tokens">{pkg.tokens}</p>
            <p className="pp-package__unit">토큰</p>
            <p className="pp-package__price pp-num">{pkg.price.toLocaleString('ko-KR')}원</p>
            <p className="pp-package__sheets">
              악보 약 <span className="pp-num">{Math.floor(pkg.tokens / SHEET_COST)}</span>장
            </p>
          </button>
        ))}
      </div>

      <Button variant="accent" size="lg" block onClick={pay} disabled={paying || !selected}>
        {paying ? '연결 중...' : '카카오페이로 결제하기'}
      </Button>

      <section className="pp-history">
        <h2 className="pp-history__title">충전 · 사용 내역</h2>
        {history === null ? (
          <div style={{ padding: 'var(--sp-5) 0', textAlign: 'center' }}><Spinner /></div>
        ) : history.length === 0 ? (
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--c-text-muted)', padding: 'var(--sp-4) 0' }}>
            아직 내역이 없어요.
          </p>
        ) : (
          history.map((item, i) => {
            const amount = amountOf(item);
            const when = item.created_at || item.date || item.timestamp;
            return (
              <div className="pp-history__row" key={item.id ?? i}>
                <span className="pp-history__desc">
                  {item.description || item.item_name || item.title || item.type || '토큰 거래'}
                </span>
                <span className={`pp-history__amount ${amount > 0 ? 'pp-history__amount--plus' : 'pp-history__amount--minus'}`}>
                  {amount > 0 ? '+' : ''}{amount}
                </span>
                <span className="pp-history__date pp-num">
                  {when ? new Date(when).toLocaleDateString('ko-KR') : ''}
                </span>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
