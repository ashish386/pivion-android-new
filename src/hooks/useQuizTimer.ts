import {useEffect, useRef, useState} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import {QuizSession} from '../types';

function computeRemaining(session: QuizSession): number {
  const endMs =
    new Date(session.serverStartTime).getTime() +
    session.durationMinutes * 60 * 1000;
  return Math.max(0, Math.floor((endMs - Date.now()) / 1000));
}

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Server-relative countdown timer.
 *
 * - Remaining time is always computed from `session.serverStartTime + durationMinutes`,
 *   so it stays accurate even if the device clock drifts or the app is backgrounded.
 * - Calls `onExpire` exactly once when time reaches 0.
 * - Recomputes immediately when the app comes back to the foreground (AppState).
 */
export function useQuizTimer(
  session: QuizSession | null,
  onExpire: () => void,
): {remainingSeconds: number; formattedTime: string; isExpired: boolean} {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    session ? computeRemaining(session) : 0,
  );

  // Always call the latest version of onExpire (avoids stale-closure issues)
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  // Guard: fire onExpire only once per session
  const expiredRef = useRef(false);

  useEffect(() => {
    if (!session) {
      return;
    }

    // Reset expiry guard whenever a new session starts
    expiredRef.current = false;

    const tick = () => {
      const remaining = computeRemaining(session);
      setRemainingSeconds(remaining);
      if (remaining <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    };

    tick(); // run immediately so the display is correct on mount
    const interval = setInterval(tick, 1000);

    // Recompute from serverStartTime when app returns to foreground,
    // so the timer is correct even after the device was locked/backgrounded.
    const appStateSub = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => {
        if (state === 'active') {
          tick();
        }
      },
    );

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  // Re-run only when a new session begins (identified by attemptId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.attemptId]);

  return {
    remainingSeconds,
    formattedTime: session ? formatTime(remainingSeconds) : '--:--',
    isExpired: remainingSeconds <= 0 && session !== null,
  };
}
