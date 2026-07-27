import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSetRecoilState } from 'recoil';
import axios from 'axios';
import { PiChatCircleDots } from 'react-icons/pi';
import { Button, Input } from '../../shared/ui';
import useToast from '../../shared/hooks/useToast';
import { isLoggedInState } from '../../authState';
import './auth.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const setLoggedIn = useSetRecoilState(isLoggedInState);

  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);

  const back = location.state?.from ?? '/';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await axios.post('/api/auth/login', { user_id: id, password: pw });
      localStorage.setItem('Token', res.data.token);
      setLoggedIn(true);
      navigate(back, { replace: true });
    } catch {
      toast.error('아이디 또는 비밀번호를 확인해주세요.');
    } finally {
      setBusy(false);
    }
  };

  const kakao = () => {
    const key = import.meta.env.VITE_KAKAO_JS_KEY;
    if (!window.Kakao) { toast.error('카카오 SDK를 불러오지 못했습니다.'); return; }
    if (!window.Kakao.isInitialized()) window.Kakao.init(key);
    window.Kakao.Auth.authorize({ redirectUri: `${window.location.origin}/auth/kakao/callback` });
  };

  return (
    <div className="pp-auth">
      <h1 className="pp-auth__title">로그인</h1>
      <p className="pp-auth__sub">악보를 만들고 보관하려면 로그인이 필요해요.</p>

      <form onSubmit={submit}>
        <Input
          label="아이디"
          value={id}
          onChange={(e) => setId(e.target.value)}
          autoComplete="username"
          required
        />
        <Input
          label="비밀번호"
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          autoComplete="current-password"
          required
        />
        <Button type="submit" variant="primary" size="lg" block disabled={busy}>
          {busy ? '확인 중...' : '로그인'}
        </Button>
      </form>

      <div className="pp-auth__divider">또는</div>

      <button type="button" className="pp-kakao" onClick={kakao}>
        <PiChatCircleDots style={{ fontSize: 18 }} aria-hidden="true" />
        카카오로 계속하기
      </button>

      <p className="pp-auth__foot">
        아직 계정이 없나요? <Link to="/signup">회원가입</Link>
      </p>
    </div>
  );
}
