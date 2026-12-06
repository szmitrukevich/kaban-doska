import { expenseTitleLimit, maxRubles } from '../contracts/expense.ts';
import { priorityValues, taskDescriptionLimit, taskStatusValues, taskTitleLimit } from '../contracts/task.ts';

export function objectSchema(
  properties: Record<string, unknown>, options: { partial?: boolean; required?: readonly string[] } = {},
) {
  return {
    type: 'object', properties, additionalProperties: false,
    ...(options.partial ? { minProperties: 1 } : { required: options.required ?? Object.keys(properties) }),
  };
}

const title = (maxLength: number) => ({ type: 'string', maxLength, pattern: '\\S' });
const date = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
const nullable = (schema: object) => ({ anyOf: [schema, { type: 'null' }] });
const identifier = { type: 'string', minLength: 1, maxLength: 100 };
export const completedField = { type: 'boolean' };
const taskDetails = {
  title: title(taskTitleLimit),
  description: { type: 'string', maxLength: taskDescriptionLimit },
  priority: { type: 'string', enum: priorityValues },
  assigneeId: nullable(identifier),
  assigneeIds: { type: 'array', uniqueItems: true, items: identifier },
};

export const taskCreateFields = {
  ...taskDetails,
  dueDate: nullable(date),
  subtasks: { type: 'array', items: objectSchema({ id: identifier, title: title(taskTitleLimit), done: completedField }) },
};

export const taskFields = {
  ...taskCreateFields,
  status: { type: 'string', enum: taskStatusValues },
};

export const expenseFields = {
  title: title(expenseTitleLimit),
  rubles: { type: 'integer', minimum: 1, maximum: maxRubles },
  date,
};

const scheduleFields = (frequency: string, maximum: number) => objectSchema({
  frequency: { const: frequency }, day: { type: 'integer', minimum: 1, maximum },
});

export const ruleFields = {
  ...taskDetails,
  subtasks: { type: 'array', items: title(taskTitleLimit) },
  schedule: {
    oneOf: [
      objectSchema({ frequency: { const: 'daily' } }),
      scheduleFields('weekly', 7),
      scheduleFields('monthly', 31),
    ],
  },
};
