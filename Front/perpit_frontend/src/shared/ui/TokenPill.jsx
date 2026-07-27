import React from 'react';
import { Link } from 'react-router-dom';
import './ui.css';

/* Shows the balance and doubles as the entry point to top-up.
 * `low` styling kicks in below one sheet's worth of tokens. */
export default function TokenPill({ balance, cost = 3, to = '/billing' }) {
  if (balance === null || balance === undefined) return null;
  const low = balance < cost;

  return (
    <Link to={to} aria-label={`토큰 잔액 ${balance}개, 충전하기`}>
      <span className={['pp-tokenpill', low ? 'pp-tokenpill--low' : ''].filter(Boolean).join(' ')}>
        <span className="pp-tokenpill__dot" aria-hidden="true" />
        <span className="pp-num">{balance}</span>
        <span>토큰</span>
      </span>
    </Link>
  );
}
