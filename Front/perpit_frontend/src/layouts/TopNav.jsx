import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { PiMusicNotesSimpleFill } from 'react-icons/pi';
import { Avatar, Button, TokenPill } from '../shared/ui';
import useSession from '../shared/hooks/useSession';
import './layouts.css';

/* Labels stay English to match the wordmark and the display face; the rest
 * of the interface copy is Korean. */
const LINKS = [
  { to: '/library', label: 'My Sheets', auth: true },
  { to: '/billing', label: 'Tokens', auth: false },
];

export default function TopNav() {
  const { isLoggedIn, userName, balance, logout } = useSession();

  return (
    <header className="pp-topnav">
      <div className="pp-container pp-topnav__inner">
        <Link to="/" className="pp-topnav__brand">
          <span className="pp-topnav__mark" aria-hidden="true"><PiMusicNotesSimpleFill /></span>
          <span className="pp-en">PerPit</span>
        </Link>

        <nav className="pp-topnav__links" aria-label="주요 메뉴">
          {LINKS.filter((l) => !l.auth || isLoggedIn).map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => `pp-topnav__link${isActive ? ' is-active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="pp-topnav__right">
          {isLoggedIn ? (
            <>
              <TokenPill balance={balance} />
              <Link to="/me" className="pp-topnav__avatar"><Avatar name={userName} /></Link>
              {/* On mobile the avatar lives in the tab bar and logout sits
                  on the profile page, so this button would be redundant. */}
              <Button variant="quiet" size="sm" onClick={logout} className="pp-hide-mobile">
                로그아웃
              </Button>
            </>
          ) : (
            <>
              <Link to="/login"><Button variant="ghost" size="sm">로그인</Button></Link>
              <Link to="/signup"><Button variant="primary" size="sm">시작하기</Button></Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
