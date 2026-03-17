export function isStale(lastActivityAt: string | null, createdAt: string): boolean {
  const referenceDate = lastActivityAt || createdAt;
  const now = new Date();
  const lastActivity = new Date(referenceDate);
  const monthsDiff = (now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24 * 30);
  return monthsDiff >= 12;
}

export function getDaysInStage(stageChangedAt: string | null): number {
  if (!stageChangedAt) return 0;
  const now = new Date();
  const stageDate = new Date(stageChangedAt);
  const daysDiff = Math.floor((now.getTime() - stageDate.getTime()) / (1000 * 60 * 60 * 24));
  return daysDiff;
}

export function getDaysInStageColor(days: number): string {
  if (days > 30) return 'text-red-500';
  if (days > 14) return 'text-amber-500';
  return 'text-mint';
}
