import axios from 'axios';
import axiosInstance from '../axiosInstance';
import sampleScore from './sampleScore';
import { BALANCE, HISTORY, PROFILE, SHEETS, sheetBySid } from './fixtures';

/* Demo mode: intercept every API call and answer from fixtures so the whole
 * signed-in UI can be reviewed without a running backend.
 * Only loaded when VITE_DEMO is set, so it never reaches a production build. */

const LATENCY = 260;
const JOB_MS = 9000;

const jobs = new Map();

const ok = (data, config) => ({
  data, status: 200, statusText: 'OK', headers: {}, config,
});

function match(config) {
  const url = (config.url ?? '').replace(config.baseURL ?? '', '');
  const method = (config.method ?? 'get').toLowerCase();
  const path = url.split('?')[0];

  if (method === 'get' && path === '/payment/balance') return BALANCE;
  if (method === 'get' && path === '/payment/history') return { data: HISTORY };
  if (method === 'get' && path === '/auth/profile') return { data: PROFILE };

  if (method === 'get' && path === '/create_sheets/mysheets') return { data: SHEETS };

  const viewSaved = path.match(/^\/create_sheets\/mysheets\/([^/]+)\/view$/);
  if (method === 'get' && viewSaved) return sampleScore(sheetBySid(viewSaved[1]).name);

  const del = path.match(/^\/create_sheets\/mysheets\/([^/]+)$/);
  if (method === 'delete' && del) return { message: 'deleted' };

  const remix = path.match(/^\/create_sheets\/mysheets\/([^/]+)\/remix$/);
  if (method === 'post' && remix) {
    const jobId = `job-${Date.now()}`;
    jobs.set(jobId, Date.now());
    return { jobId };
  }

  if (method === 'post' && path === '/create_sheets') {
    const jobId = `job-${Date.now()}`;
    jobs.set(jobId, Date.now());
    return { jobId };
  }

  const preview = path.match(/^\/create_sheets\/([^/]+)\/view$/);
  if (method === 'get' && preview) {
    // Blob URL keeps the "fetch the presigned file" code path intact.
    const blob = new Blob([sampleScore('방금 만든 악보')], { type: 'application/xml' });
    return { view_url: URL.createObjectURL(blob) };
  }

  const add = path.match(/^\/create_sheets\/([^/]+)\/add$/);
  if (method === 'post' && add) return { message: 'saved' };

  const job = path.match(/^\/create_sheets\/([^/]+)$/);
  if (method === 'get' && job) {
    const started = jobs.get(job[1]);
    const done = started ? Date.now() - started > JOB_MS : true;
    return { status: done ? 'completed' : 'processing', title: '방금 만든 악보' };
  }

  return undefined;
}

function demoAdapter(fallback) {
  return (config) => new Promise((resolve, reject) => {
    const result = match(config);
    if (result === undefined) {
      if (fallback) { fallback(config).then(resolve, reject); return; }
      reject(new Error(`[demo] unhandled request: ${config.method} ${config.url}`));
      return;
    }
    setTimeout(() => resolve(ok(result, config)), LATENCY);
  });
}

export default function installDemo() {
  let fallback = null;
  try {
    fallback = axios.getAdapter(axios.defaults.adapter);
  } catch {
    fallback = null;
  }

  const adapter = demoAdapter(fallback);
  axiosInstance.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;

  // Flips the app into its signed-in state.
  localStorage.setItem('Token', 'demo-token');

  console.info('%c[demo] 데모 모드 — 모든 API가 가짜 데이터로 응답합니다.', 'color:#C05621');
}
