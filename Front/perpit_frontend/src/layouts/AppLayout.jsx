import React from 'react';
import { Outlet } from 'react-router-dom';
import TopNav from './TopNav';
import BottomTabs from './BottomTabs';
import './layouts.css';

export default function AppLayout() {
  return (
    <div className="pp-shell">
      <TopNav />
      <main className="pp-main">
        <Outlet />
      </main>
      {/* Rendered before the footer so CSS can pad the footer when the tab
          bar is present — it is fixed, so DOM order does not affect layout. */}
      <BottomTabs />
      <footer className="pp-footer">
        <div className="pp-container">
          © <span className="pp-num">2026</span> PerPit · 오디오를 악보로 바꾸는 가장 빠른 방법
        </div>
      </footer>
    </div>
  );
}
