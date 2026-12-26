import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/** Sisa detik penguncian setelah terlalu banyak percobaan; 0 = boleh mencoba */
export function useLockout() {
  const errors = usePage().props.errors as Record<string, string> | undefined;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const until = Date.now() + Number(errors?.retryAfter ?? 0) * 1000;
    const tick = () =>
      setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [errors]);

  return seconds;
}
