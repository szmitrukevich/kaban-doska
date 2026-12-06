import { randomUUID } from 'node:crypto';
import { addDays, moscowDate } from '../contracts/calendar.ts';
import type { Schedule } from '../contracts/recurring.ts';
import type { PlannerStore } from './db.ts';

const moscowClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export function matchesSchedule(schedule: Schedule, date: string) {
  if (schedule.frequency === 'daily') return true;
  const day = new Date(date);
  if (schedule.frequency === 'weekly') return (day.getUTCDay() || 7) === schedule.day;

  const endOfMonth = new Date(date);
  endOfMonth.setUTCMonth(day.getUTCMonth() + 1, 0);
  return day.getUTCDate() === Math.min(schedule.day, endOfMonth.getUTCDate());
}

export function nextScheduleDate(schedule: Schedule, start: string) {
  let date = start;
  while (!matchesSchedule(schedule, date)) date = addDays(date, 1);
  return date;
}

export function runScheduledTasks(store: PlannerStore, date: string) {
  let created = 0;
  for (const rule of store.rules.list()) {
    if (!rule.active || date < rule.startsOn || !matchesSchedule(rule.schedule, date)) continue;

    const added = store.generateTask(rule.id, date, {
      id: randomUUID(),
      board: 'recurring',
      status: 'new',
      title: rule.title,
      description: rule.description,
      priority: rule.priority,
      assignee: rule.assignee,
      assignees: rule.assignees,
      subtasks: rule.subtasks.map((title) => ({ id: randomUUID(), title, done: false })),
      dueDate: date,
    });
    if (added) created += 1;
  }
  return created;
}

export function startScheduler(
  run: (date: string) => void | Promise<void>, onError: (error: unknown) => void, targetHour = 0,
) {
  const scheduledMinute = `${String(targetHour).padStart(2, '0')}:00:`;
  const millisecondsPerDay = 86_400_000;

  function scheduleNext(): ReturnType<typeof setTimeout> {
    const now = new Date();
    const [hour, minute, second] = moscowClock.format(now).split(':').map(Number);
    const elapsed = ((hour * 60 + minute) * 60 + second) * 1000 + now.getUTCMilliseconds();
    const target = targetHour * 3_600_000;
    const tomorrow = elapsed >= target;
    const scheduledDate = addDays(moscowDate(now), tomorrow ? 1 : 0);
    const remaining = target - elapsed + (tomorrow ? millisecondsPerDay : 0);

    return setTimeout(() => {
      const current = new Date();
      timer = scheduleNext();
      try {
        if (moscowDate(current) === scheduledDate && moscowClock.format(current).startsWith(scheduledMinute)) {
          void Promise.resolve(run(scheduledDate)).catch(onError);
        }
      } catch (error) {
        onError(error);
      }
    }, remaining);
  }

  let timer = scheduleNext();
  return () => clearTimeout(timer);
}
