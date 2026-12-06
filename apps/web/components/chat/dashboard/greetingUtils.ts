export function getTimeGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Working late";
}

export function formatHeaderDate(now: Date = new Date()): string {
  return now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getRelativeDueLabel(
  dateStr?: string,
  now: Date = new Date(),
): { label: string; isOverdue: boolean; isUrgent: boolean } | null {
  if (!dateStr) return null;

  const todayIso = getTodayIsoDate(now);
  const targetIso = dateStr.slice(0, 10);

  const todayMs = new Date(`${todayIso}T00:00:00`).getTime();
  const targetMs = new Date(`${targetIso}T00:00:00`).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diffDays = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      label: `${overdueDays}d overdue`,
      isOverdue: true,
      isUrgent: true,
    };
  }
  if (diffDays === 0) {
    return { label: "Today", isOverdue: false, isUrgent: true };
  }
  if (diffDays === 1) {
    return { label: "Tomorrow", isOverdue: false, isUrgent: true };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays}d`, isOverdue: false, isUrgent: false };
  }

  const formatted = new Date(`${targetIso}T00:00:00`).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric" },
  );
  return { label: formatted, isOverdue: false, isUrgent: false };
}

export function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime) return "";
  return endTime ? `${startTime} - ${endTime}` : startTime;
}
