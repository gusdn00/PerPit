import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import AppLayout from '../layouts/AppLayout';
import AuthLayout from '../layouts/AuthLayout';

import HomePage from '../features/home/HomePage';
import CreatePage from '../features/create/CreatePage';
import ViewerPage from '../features/sheet/ViewerPage';
import LibraryPage from '../features/library/LibraryPage';
import BillingPage from '../features/billing/BillingPage';
import PaymentResultPage from '../features/billing/PaymentResultPage';
import ProfilePage from '../features/user/ProfilePage';
import LoginPage from '../features/auth/LoginPage';
import SignupPage from '../features/auth/SignupPage';
import KakaoCallbackPage from '../features/auth/KakaoCallbackPage';

/* KakaoPay appends pg_token and partner_order_id to the return URL, so the
 * payment redirects must carry the query string across. */
function Redirect({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main app chrome */}
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/billing/success" element={<PaymentResultPage outcome="success" />} />
          <Route path="/billing/cancel" element={<PaymentResultPage outcome="cancel" />} />
          <Route path="/billing/fail" element={<PaymentResultPage outcome="fail" />} />
          <Route path="/me" element={<ProfilePage />} />
        </Route>

        {/* Auth: no nav chrome */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/kakao/callback" element={<KakaoCallbackPage />} />
        </Route>

        {/* Viewer: full bleed, owns the whole window */}
        <Route path="/sheet/:id" element={<ViewerPage mode="sheet" />} />
        <Route path="/preview/:id" element={<ViewerPage mode="preview" />} />

        {/* Old URLs kept alive — KakaoPay redirect targets and any shared links */}
        <Route path="/file-upload" element={<Navigate to="/create" replace />} />
        <Route path="/mysheets" element={<Navigate to="/library" replace />} />
        <Route path="/mypage" element={<Navigate to="/me" replace />} />
        <Route path="/payment" element={<Navigate to="/billing" replace />} />
        <Route path="/payment/success" element={<Redirect to="/billing/success" />} />
        <Route path="/payment/cancel" element={<Redirect to="/billing/cancel" />} />
        <Route path="/payment/fail" element={<Redirect to="/billing/fail" />} />
        <Route path="/sheet-viewer" element={<Navigate to="/library" replace />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
