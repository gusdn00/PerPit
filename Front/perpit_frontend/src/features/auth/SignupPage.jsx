import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button, Input } from '../../shared/ui';
import useToast from '../../shared/hooks/useToast';
import './auth.css';

const EMPTY = { userid: '', username: '', password: '', confirmPw: '', email: '' };

export default function SignupPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [idChecked, setIdChecked] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((x) => ({ ...x, [key]: null }));
    if (key === 'userid') setIdChecked(false);
  };

  /* Rules mirror Back/perpit_backend/schemas.py (UserCreate) so the form
   * catches problems before the server returns an opaque 422. */
  const idRule = (v) => {
    if (!/^[a-zA-Z0-9]+$/.test(v)) return '아이디는 영문과 숫자만 쓸 수 있어요.';
    if (v.length < 8 || v.length > 20) return '아이디는 8~20자여야 해요.';
    return null;
  };

  const validate = () => {
    const next = {};
    next.userid = idRule(form.userid.trim());
    const name = form.username.trim();
    if (name.length < 2 || name.length > 10) next.username = '이름은 2~10자여야 해요.';
    if (form.password.length < 8 || form.password.length > 20) {
      next.password = '비밀번호는 8~20자여야 해요.';
    }
    if (form.password !== form.confirmPw) next.confirmPw = '비밀번호가 일치하지 않아요.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = '이메일 형식을 확인해주세요.';

    Object.keys(next).forEach((k) => { if (!next[k]) delete next[k]; });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const checkId = async () => {
    const problem = idRule(form.userid.trim());
    if (problem) {
      setErrors((x) => ({ ...x, userid: problem }));
      return;
    }
    try {
      const res = await axios.get('/api/auth/check-id', { params: { id: form.userid } });
      setIdChecked(true);
      toast.success(res.data?.message ?? '사용할 수 있는 아이디예요.');
    } catch {
      setIdChecked(false);
      setErrors((x) => ({ ...x, userid: '이미 사용 중인 아이디예요.' }));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await axios.post('/api/auth/signup', {
        user_id: form.userid,
        name: form.username,
        password: form.password,
        email: form.email,
      });
      toast.success('가입이 완료됐어요. 로그인해주세요.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(`가입에 실패했어요. ${err.response?.data?.message ?? ''}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pp-auth">
      <h1 className="pp-auth__title">회원가입</h1>
      <p className="pp-auth__sub">가입하면 만든 악보가 계정에 저장돼요.</p>

      <form onSubmit={submit}>
        <div className="pp-auth__row">
          <Input
            label="아이디 (영문·숫자 8~20자)"
            value={form.userid}
            onChange={set('userid')}
            error={errors.userid}
            autoComplete="username"
            maxLength={20}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="pp-auth__rowbtn"
            onClick={checkId}
          >
            {idChecked ? '확인됨' : '중복 확인'}
          </Button>
        </div>

        <Input
          label="이름"
          value={form.username}
          onChange={set('username')}
          error={errors.username}
          maxLength={10}
        />
        <Input
          label="비밀번호 (8~20자)"
          type="password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          autoComplete="new-password"
          maxLength={20}
        />
        <Input
          label="비밀번호 확인"
          type="password"
          value={form.confirmPw}
          onChange={set('confirmPw')}
          error={errors.confirmPw}
          autoComplete="new-password"
          maxLength={20}
        />
        <Input
          label="이메일"
          type="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          autoComplete="email"
        />

        <Button type="submit" variant="primary" size="lg" block disabled={busy}>
          {busy ? '가입 중...' : '가입하기'}
        </Button>
      </form>

      <p className="pp-auth__foot">
        이미 계정이 있나요? <Link to="/login">로그인</Link>
      </p>
    </div>
  );
}
