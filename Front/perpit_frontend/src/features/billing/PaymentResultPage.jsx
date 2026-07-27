import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PiCheck, PiWarning, PiX } from 'react-icons/pi';
import { Button, Spinner } from '../../shared/ui';
import useSession from '../../shared/hooks/useSession';
import axiosInstance from '../../axiosInstance';
import './billing.css';

/* One component covers success / cancel / fail — they only differ in copy,
 * icon and which actions make sense. */
export default function PaymentResultPage({ outcome }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { balance, refreshBalance } = useSession();
  const [phase, setPhase] = useState(outcome === 'success' ? 'working' : outcome);

  useEffect(() => {
    if (outcome !== 'success') return;

    const pgToken = params.get('pg_token');
    const orderId = params.get('partner_order_id') ?? localStorage.getItem('payment_order_id');

    if (!pgToken || !orderId) {
      // Backend already approved and redirected here.
      refreshBalance();
      setPhase('success');
      return;
    }

    axiosInstance.get('/payment/approve', {
      params: { pg_token: pgToken, partner_order_id: orderId },
    })
      .then(() => {
        localStorage.removeItem('payment_order_id');
        return refreshBalance();
      })
      .then(() => setPhase('success'))
      .catch(() => setPhase('error'));
  }, [outcome, params, refreshBalance]);

  if (phase === 'working') {
    return (
      <div className="pp-result">
        <Spinner large />
        <p className="pp-result__sub" style={{ marginTop: 'var(--sp-4)' }}>결제를 확인하는 중이에요...</p>
      </div>
    );
  }

  const VIEW = {
    success: {
      cls: 'ok', icon: <PiCheck />, title: '충전 완료',
      sub: '토큰이 계정에 반영됐어요.',
    },
    cancel: {
      cls: 'warn', icon: <PiWarning />, title: '결제를 취소했어요',
      sub: '언제든 다시 시도할 수 있어요.',
    },
    fail: {
      cls: 'bad', icon: <PiX />, title: '결제에 실패했어요',
      sub: '카드사 또는 네트워크 문제일 수 있어요.',
    },
    error: {
      cls: 'bad', icon: <PiX />, title: '결제 확인 중 문제가 생겼어요',
      sub: '결제가 처리됐는데도 반영되지 않았다면 잠시 뒤 잔액을 확인해주세요.',
    },
  }[phase] ?? {};

  return (
    <div className="pp-result">
      <div className={`pp-result__icon pp-result__icon--${VIEW.cls}`} aria-hidden="true">
        {VIEW.icon}
      </div>
      <h1 className="pp-result__title">{VIEW.title}</h1>
      <p className="pp-result__sub">{VIEW.sub}</p>

      {phase === 'success' && balance !== null && (
        <p className="pp-result__sub">
          현재 잔액 <strong className="pp-num">{balance}</strong>토큰
        </p>
      )}

      <div className="pp-result__actions">
        {phase === 'success' ? (
          <>
            <Button variant="ghost" onClick={() => navigate('/billing')}>내역 보기</Button>
            <Button variant="primary" onClick={() => navigate('/')}>악보 만들기</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => navigate('/')}>홈으로</Button>
            <Button variant="primary" onClick={() => navigate('/billing')}>다시 시도</Button>
          </>
        )}
      </div>
    </div>
  );
}
