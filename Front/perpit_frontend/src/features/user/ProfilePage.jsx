import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PiCoins, PiMusicNotesSimple, PiSignOut } from 'react-icons/pi';
import { Avatar, Button, Card, Spinner } from '../../shared/ui';
import useSession from '../../shared/hooks/useSession';
import useToast from '../../shared/hooks/useToast';
import axiosInstance from '../../axiosInstance';
import './profile.css';

export default function ProfilePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { balance, logout } = useSession();
  const [profile, setProfile] = useState(null);
  const [sheetCount, setSheetCount] = useState(null);

  useEffect(() => {
    axiosInstance.get('/auth/profile')
      .then((res) => setProfile(res.data?.data ?? null))
      .catch(() => { toast.error('프로필을 불러오지 못했습니다.'); setProfile(false); });

    axiosInstance.get('/create_sheets/mysheets')
      .then((res) => setSheetCount((res.data?.data ?? []).length))
      .catch(() => setSheetCount(0));
  }, [toast]);

  if (profile === null) {
    return (
      <div className="pp-container pp-profile" style={{ textAlign: 'center' }}>
        <Spinner large />
      </div>
    );
  }

  if (profile === false) {
    return (
      <div className="pp-container pp-profile">
        <p className="pp-profile__empty">프로필 정보를 표시할 수 없어요.</p>
      </div>
    );
  }

  return (
    <div className="pp-container pp-profile">
      <div className="pp-profile__head">
        <Avatar name={profile.name} className="pp-profile__avatar" />
        <div>
          <h1 className="pp-profile__name">{profile.name}</h1>
          <p className="pp-profile__id pp-num">@{profile.user_id}</p>
        </div>
      </div>

      <div className="pp-profile__stats">
        <Card
          interactive
          onClick={() => navigate('/library')}
          className="pp-profile__stat"
        >
          <PiMusicNotesSimple className="pp-profile__stat-icon" aria-hidden="true" />
          <p className="pp-profile__stat-value pp-num">{sheetCount ?? '—'}</p>
          <p className="pp-profile__stat-label">만든 악보</p>
        </Card>

        <Card
          interactive
          onClick={() => navigate('/billing')}
          className="pp-profile__stat"
        >
          <PiCoins className="pp-profile__stat-icon" aria-hidden="true" />
          <p className="pp-profile__stat-value pp-num">{balance ?? '—'}</p>
          <p className="pp-profile__stat-label">보유 토큰</p>
        </Card>
      </div>

      <Card className="pp-profile__details">
        <div className="pp-profile__row">
          <span className="pp-profile__key">이름</span>
          <span className="pp-profile__val">{profile.name}</span>
        </div>
        <div className="pp-profile__row">
          <span className="pp-profile__key">아이디</span>
          <span className="pp-profile__val pp-num">{profile.user_id}</span>
        </div>
        <div className="pp-profile__row">
          <span className="pp-profile__key">이메일</span>
          <span className="pp-profile__val">{profile.email}</span>
        </div>
      </Card>

      <Button variant="ghost" onClick={logout} style={{ marginTop: 'var(--sp-5)' }}>
        <PiSignOut aria-hidden="true" /> 로그아웃
      </Button>
    </div>
  );
}
