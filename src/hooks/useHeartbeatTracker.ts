import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { formatMinutesToHours, getTodayDateKey } from '../lib/formatters';

const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes (Firebase Spark Free-Tier optimized)

export interface HeartbeatState {
  todayMinutes: number;
  formattedToday: string;
  liveSeconds: number;
  isTracking: boolean;
  lastSyncedAt: Date | null;
}

export function useHeartbeatTracker(): HeartbeatState {
  const { user } = useAuth();
  const { activeOrg, timeLogs, upsertHeartbeat, setMemberOnlineStatus } = useOrg();

  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [elapsedSecondsSinceSync, setElapsedSecondsSinceSync] = useState<number>(0);
  const initializedKeyRef = useRef<string | null>(null);

  const todayKey = getTodayDateKey();

  const dbTodayMinutes = useMemo(() => {
    if (!user) return 0;
    const log = timeLogs.find((l) => l.uid === user.uid && l.date === todayKey);
    return log?.totalMinutes ?? 0;
  }, [timeLogs, user, todayKey]);

  // Initial clock-in check/create on login + active org mount
  useEffect(() => {
    if (!user || !activeOrg) {
      initializedKeyRef.current = null;
      return;
    }

    const sessionKey = `${activeOrg.id}:${user.uid}:${todayKey}`;
    if (initializedKeyRef.current !== sessionKey) {
      initializedKeyRef.current = sessionKey;
      upsertHeartbeat(0)
        .then(() => {
          setLastSyncedAt(new Date());
          setElapsedSecondsSinceSync(0);
        })
        .catch((err) => console.error('Initial heartbeat failed:', err));
    }
  }, [user, activeOrg, todayKey, upsertHeartbeat]);

  // 5-minute Firestore heartbeat interval (only when tab is visible)
  useEffect(() => {
    if (!user || !activeOrg) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        upsertHeartbeat(5)
          .then(() => {
            setLastSyncedAt(new Date());
            setElapsedSecondsSinceSync(0);
          })
          .catch((err) => console.error('Heartbeat sync error:', err));
      }
    }, HEARTBEAT_INTERVAL_MS);

    const handleBeforeUnload = () => {
      setMemberOnlineStatus(false);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [user, activeOrg, upsertHeartbeat, setMemberOnlineStatus]);

  // Local 1-second UI tick for live session indicator (0 extra Firestore writes)
  useEffect(() => {
    if (!user || !activeOrg) return;
    const ticker = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setElapsedSecondsSinceSync((prev) => (prev + 1) % 300);
      }
    }, 1000);
    return () => window.clearInterval(ticker);
  }, [user, activeOrg]);

  const extraMins = Math.floor(elapsedSecondsSinceSync / 60);
  const liveSeconds = elapsedSecondsSinceSync % 60;
  const todayMinutes = dbTodayMinutes + extraMins;

  return {
    todayMinutes,
    formattedToday: formatMinutesToHours(todayMinutes),
    liveSeconds,
    isTracking: Boolean(user && activeOrg),
    lastSyncedAt,
  };
}
