import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSetRecoilState } from 'recoil';
import axios from 'axios';
import { Spinner } from '../../shared/ui';
import { isLoggedInState } from '../../authState';
import './auth.css';

export default function KakaoCallbackPage() {
  const navigate = useNavigate();
  const setLoggedIn = useSetRecoilState(isLoggedInState);
  const [message, setMessage] = useState('카카오 로그인을 확인하는 중이에요...');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('code');
    if (!code) {
      setFailed(true);
      setMessage('인증 코드가 없어요. 다시 시도해주세요.');
      return;
    }

    (async () => {
      try {
        const tokenRes = await axios.post(
          'https://kauth.kakao.com/oauth/token',
          new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: import.meta.env.VITE_KAKAO_JS_KEY,
            redirect_uri: `${window.location.origin}/auth/kakao/callback`,
            code,
          }),
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        const res = await axios.post('/api/auth/kakao', {
          access_token: tokenRes.data.access_token,
        });
        localStorage.setItem('Token', res.data.token);
        setLoggedIn(true);
        navigate('/', { replace: true });
      } catch {
        setFailed(true);
        setMessage('로그인에 실패했어요. 로그인 화면으로 돌아갑니다.');
        setTimeout(() => navigate('/login', { replace: true }), 2000);
      }
    })();
  }, [navigate, setLoggedIn]);

  return (
    <div className="pp-auth__center">
      {!failed && <Spinner large />}
      <p>{message}</p>
    </div>
  );
}
