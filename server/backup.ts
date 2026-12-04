import { createBackup, latestBackup, pruneBackups, withBackupLock } from './db.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION = 30;
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

export const runScheduledBackup = async (): Promise<string | null> =>
  withBackupLock(async () => {
    const summary = await createBackup('scheduled', 'system');
    const pruned = await pruneBackups(RETENTION);
    console.log(
      `[careeros] scheduled backup ${summary.id} captured ${summary.userCount} accounts${pruned ? ` (pruned ${pruned} old)` : ''}`,
    );
    return summary.id;
  });

/**
 * Daily snapshot of student registration data into `user_backups`, guarded by a
 * MySQL advisory lock so multiple published instances never double-run it.
 */
export const startBackupScheduler = (): void => {
  const tick = async () => {
    try {
      const latest = await latestBackup();
      const due = !latest || Date.now() - new Date(latest.createdAt).getTime() >= DAY_MS;
      if (due) await runScheduledBackup();
    } catch (error) {
      console.error('[careeros] backup scheduler error', (error as Error).message);
    }
  };

  void tick();
  const timer = setInterval(() => {
    void tick();
  }, CHECK_INTERVAL_MS);
  timer.unref();
};
