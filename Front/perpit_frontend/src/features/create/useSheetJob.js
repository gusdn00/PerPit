import { useCallback, useEffect, useRef, useState } from 'react';
import axiosInstance from '../../axiosInstance';

const POLL_MS = 3000;

/* Polls a generation job until it settles.
 * The old ConvertingPage did this inside a component that also owned the
 * layout, so navigating away mid-job left the interval running. */
export default function useSheetJob(jobId) {
  const [status, setStatus] = useState(jobId ? 'pending' : 'idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const timers = useRef([]);

  const clearAll = useCallback(() => {
    timers.current.forEach(clearInterval);
    timers.current = [];
  }, []);

  useEffect(() => {
    if (!jobId) return undefined;
    setStatus('pending');
    setProgress(0);

    // Backend reports no percentage, so creep towards 90 and let completion
    // snap it to 100 rather than showing a bar that never moves.
    const creep = setInterval(() => {
      setProgress((p) => (p < 90 ? p + 2 : p));
    }, 400);

    const poll = setInterval(async () => {
      try {
        const res = await axiosInstance.get(`/create_sheets/${jobId}`);
        const next = res.data?.status;
        setStatus(next);
        if (next === 'completed') {
          clearAll();
          setProgress(100);
          setResult(res.data);
        } else if (next === 'failed') {
          clearAll();
        }
      } catch {
        // transient network errors keep the poll alive
      }
    }, POLL_MS);

    timers.current = [creep, poll];
    return clearAll;
  }, [jobId, clearAll]);

  return { status, progress, result };
}
