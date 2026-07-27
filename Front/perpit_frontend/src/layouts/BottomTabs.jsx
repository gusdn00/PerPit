import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  PiCoins, PiHouse, PiHouseFill, PiCoinsFill,
  PiMusicNotesSimple, PiMusicNotesSimpleFill, PiUser, PiUserFill,
} from 'react-icons/pi';
import useSession from '../shared/hooks/useSession';
import './layouts.css';

/* Mobile primary navigation. Hidden above 768px, where TopNav carries the
 * same destinations. */
const TABS = [
  { to: '/', label: '홈', icon: <PiHouse />, active: <PiHouseFill />, end: true },
  { to: '/library', label: '내 악보', icon: <PiMusicNotesSimple />, active: <PiMusicNotesSimpleFill /> },
  { to: '/billing', label: '요금제', icon: <PiCoins />, active: <PiCoinsFill /> },
  { to: '/me', label: '내 정보', icon: <PiUser />, active: <PiUserFill /> },
];

export default function BottomTabs() {
  const { isLoggedIn } = useSession();

  // Signed-out visitors only have the landing page and auth screens, so the
  // tab bar would be three dead ends.
  if (!isLoggedIn) return null;

  return (
    <nav className="pp-tabbar" aria-label="모바일 메뉴">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `pp-tabbar__item${isActive ? ' is-active' : ''}`}
        >
          {({ isActive }) => (
            <>
              <span className="pp-tabbar__icon" aria-hidden="true">
                {isActive ? tab.active : tab.icon}
              </span>
              <span className="pp-tabbar__label">{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
