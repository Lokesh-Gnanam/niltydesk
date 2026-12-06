import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { formatMinutesToHours, formatTimeOnly, getTodayDateKey } from '../lib/formatters';

const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes (Spark Free Tier optimized)

export interface SessionTrackerState {
  todayMinutes: number;
  formattedToday: string;
  firstLoginFormatted: string;
  liveSeconds: number;
  isTracking: boolean;
}

export function useSessionTracker(): SessionTrackerState {
  const { user, registerBeforeSignOut } = useAuth();
  const {
    activeOrg,
    timeLogs,
    recordLoginSession,
    recordHeartbeatTick,
    recordLogoutSession,
  } = useOrg();

  const [elapsedSecondsSinceSync, setElapsedSecondsSinceSync] = useState<number>(0);
  const initializedSessionRef = useRef<string | null>(null);
  const todayKey = getTodayDateKey();

  const todayLog = useMemo(() => {
    if (!user) return null;
    return timeLogs.find((l) => l.uid === user.uid && l.date === todayKey) || null;
  }, [timeLogs, user, todayKey]);

  // Register logoutTime stamper before Firebase signOut completes
  useEffect(() => {
    if (!user || !activeOrg) return;
    return registerBeforeSignOut(async () => {
      await recordLogoutSession();
    });
  }, [user, activeOrg, registerBeforeSignOut, recordLogoutSession]);

  // Immediately record/resume session on login verification
  useEffect(() => {
    if (!user || !activeOrg) {
      initializedSessionRef.current = null;
      return;
    }

    const sessionKey = `${activeOrg.id}:${user.uid}:${todayKey}`;
    if (initializedSessionRef.current !== sessionKey) {
      initializedSessionRef.current = sessionKey;
      recordLoginSession()
        .then(() => setElapsedSecondsSinceSync(0))
        .catch((err) => console.error('Failed to record login session:', err));
    }
  }, [user, activeOrg, todayKey, recordLoginSession]);

  // 5-minute atomic increment(5) heartbeat while tab is active
  useEffect(() => {
    if (!user || !activeOrg) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        recordHeartbeatTick()
          .then(() => setElapsedSecondsSinceSync(0))
          .catch((err) => console.error('Heartbeat tick error:', err));
      }
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [user, activeOrg, recordHeartbeatTick]);

  // Local 1-second UI tick for smooth live counter (0 extra Firestore writes)
  useEffect(() => {
    if (!user || !activeOrg) return;
    const ticker = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setElapsedSecondsSinceSync((prev) => (prev + 1) % 300);
      }
    }, 1000);
    return () => window.clearInterval(ticker);
  }, [user, activeOrg]);

  const dbTodayMinutes = todayLog?.totalMinutes ?? 0;
  const extraMins = Math.floor(elapsedSecondsSinceSync / 60);
  const liveSeconds = elapsedSecondsSinceSync % 60;
  const todayMinutes = dbTodayMinutes + extraMins;

  return {
    todayMinutes,
    formattedToday: formatMinutesToHours(todayMinutes),
    firstLoginFormatted: todayLog
      ? formatTimeOnly(todayLog.firstLoginAt)
      : formatTimeOnly(new Date().toISOString()),
    liveSeconds,
    isTracking: Boolean(user && activeOrg),
  };
}
