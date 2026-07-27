import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { PiMusicNotesSimpleFill } from 'react-icons/pi';
import './layouts.css';

export default function AuthLayout() {
  return (
    <div className="pp-authlayout">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <Link to="/" className="pp-topnav__brand" style={{ marginBottom: 'var(--sp-5)' }}>
          <span className="pp-topnav__mark" aria-hidden="true"><PiMusicNotesSimpleFill /></span>
          PerPit
        </Link>
        <Outlet />
      </div>
    </div>
  );
}
