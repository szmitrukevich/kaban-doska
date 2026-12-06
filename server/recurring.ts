import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { addDays, moscowDate } from '../contracts/calendar.ts';
import type { RecurringRule, RecurringRuleDraft } from '../contracts/recurring.ts';
import { apiError } from './api-data.ts';
import type { AssigneeDirectory, AssignmentFields } from './api-data.ts';
import type { PlannerStore, StoredRule } from './db.ts';
import { nextScheduleDate } from './schedule.ts';
import { objectSchema, ruleFields } from './schemas.ts';

type IdParams = { id: string };
type NewRule = Partial<RecurringRuleDraft> & Pick<RecurringRuleDraft, 'title' | 'priority' | 'schedule'> & AssignmentFields;
type RulePatch = Partial<RecurringRuleDraft> & AssignmentFields & { active?: boolean };

function presentRule(rule: StoredRule, tomorrow: string): RecurringRule {
  const { startsOn, id, title, description, priority, assignee, assignees, subtasks, schedule, active } = rule;
  const start = startsOn > tomorrow ? startsOn : tomorrow;
  return {
    id, title, description, priority, assignee, assignees, subtasks, schedule, active,
    nextDate: active ? nextScheduleDate(schedule, start) : null,
  };
}

export function registerRecurringRoutes(app: FastifyInstance, store: PlannerStore, now: () => Date, assignees: AssigneeDirectory) {
  const tomorrow = () => addDays(moscowDate(now()), 1);

  app.get('/api/recurring-rules', () => {
    const date = tomorrow();
    return store.rules.list().map((rule) => presentRule(rule, date));
  });

  app.post<{ Body: NewRule }>('/api/recurring-rules', {
    schema: { body: objectSchema(ruleFields, { required: ['title', 'priority', 'schedule'] }) },
  }, ({ body }, reply) => {
    const { title, description = '', priority, schedule, subtasks = [] } = body;
    const rule = {
      priority, schedule,
      id: randomUUID(), active: true, startsOn: tomorrow(),
      title: title.trim(), description: description.trim(),
      ...assignees.resolve(body),
      subtasks: subtasks.map((item) => item.trim()),
    };
    store.rules.insert(rule);
    return reply.code(201).send(presentRule(rule, rule.startsOn));
  });

  app.patch<{ Params: IdParams; Body: RulePatch }>('/api/recurring-rules/:id', {
    schema: { body: objectSchema({ ...ruleFields, active: { type: 'boolean' } }, { partial: true }) },
  }, ({ params, body }) => {
    const current = store.rules.find(params.id);
    if (!current) throw apiError(404, 'Правило уже удалено.');

    const { title, description, priority, schedule, active, subtasks } = body;
    const date = tomorrow();
    const rule = {
      ...current,
      startsOn: date,
      title: title?.trim() ?? current.title,
      description: description?.trim() ?? current.description,
      priority: priority ?? current.priority,
      schedule: schedule ?? current.schedule,
      active: active ?? current.active,
      ...assignees.resolve(body, current.assignees),
      subtasks: subtasks?.map((item) => item.trim()) ?? current.subtasks,
    };
    store.rules.replace(rule);
    return presentRule(rule, date);
  });

  app.delete<{ Params: IdParams }>('/api/recurring-rules/:id', ({ params }, reply) => {
    if (!store.rules.remove(params.id)) throw apiError(404, 'Правило уже удалено.');
    return reply.code(204).send();
  });
}
