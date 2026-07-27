import { useCallback, useEffect, useState } from 'react';
import { useRecoilState } from 'recoil';
import { useNavigate } from 'react-router-dom';
import { isLoggedInState } from '../../authState';
import axiosInstance from '../../axiosInstance';

/* The balance endpoint has been seen returning a bare number, a flat object,
 * and a { data: { ... } } envelope. Normalise all three shapes here so no
 * component has to know about it. */
export function readBalance(raw) {
  if (typeof raw === 'number') return raw;
  const inner = raw?.data ?? raw;
  return inner?.token_balance ?? inner?.balance ?? inner?.tokens ?? inner?.token ?? 0;
}

export default function useSession() {
  const [isLoggedIn, setIsLoggedIn] = useRecoilState(isLoggedInState);
  const [userName, setUserName] = useState(null);
  const [balance, setBalance] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('Token')) setIsLoggedIn(true);
  }, [setIsLoggedIn]);

  const refreshBalance = useCallback(() => {
    if (!localStorage.getItem('Token')) { setBalance(null); return Promise.resolve(null); }
    return axiosInstance.get('/payment/balance')
      .then((res) => { const b = readBalance(res.data); setBalance(b); return b; })
      .catch(() => { setBalance(null); return null; });
  }, []);

  useEffect(() => {
    if (!isLoggedIn) { setUserName(null); setBalance(null); return; }
    refreshBalance();
    axiosInstance.get('/auth/profile')
      .then((res) => setUserName(res.data?.data?.name ?? null))
      .catch(() => setUserName(null));
  }, [isLoggedIn, refreshBalance]);

  const logout = useCallback(() => {
    localStorage.removeItem('Token');
    setIsLoggedIn(false);
    setUserName(null);
    setBalance(null);
    navigate('/');
  }, [navigate, setIsLoggedIn]);

  return { isLoggedIn, userName, balance, refreshBalance, logout };
}
