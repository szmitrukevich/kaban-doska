import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Expense } from '../contracts/expense.ts';
import type { RecurringRule } from '../contracts/recurring.ts';
import type { Board, Task, TaskAssignments } from '../contracts/task.ts';

export type StoredRule = Omit<RecurringRule, 'nextDate'> & { startsOn: string };
type StoredTask = Task & { board: Board };
type Table = 'tasks' | 'expenses' | 'recurring_rules';

function decodeTaskRecord<T extends TaskAssignments & { subtasks: unknown[] }>(data: string): T {
  const record = JSON.parse(data) as T;
  const assignees = record.assignees ?? (record.assignee ? [record.assignee] : []);
  return { ...record, assignees, assignee: assignees[0] ?? null, subtasks: record.subtasks ?? [] };
}

function recordStore<T extends { id: string }>(db: DatabaseSync, table: Table, decode: (data: string) => T = JSON.parse) {
  const list = db.prepare(`SELECT data FROM ${table} ORDER BY rowid`);
  const find = db.prepare(`SELECT data FROM ${table} WHERE id = ?`);
  const insert = db.prepare(`INSERT INTO ${table} (id, data) VALUES (?, ?)`);
  const replace = db.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`);
  const remove = db.prepare(`DELETE FROM ${table} WHERE id = ?`);

  return {
    list: () => list.all().map(({ data }) => decode(String(data))),
    find(id: string) {
      const row = find.get(id);
      return row ? decode(String(row.data)) : undefined;
    },
    insert: (record: T) => insert.run(record.id, JSON.stringify(record)),
    replace: (record: T) => replace.run(JSON.stringify(record), record.id),
    remove: (id: string) => Boolean(remove.run(id).changes),
  };
}

export function openPlannerStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK (json_valid(data))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK (json_valid(data))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK (json_valid(data))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS recurring_runs (
      rule_id TEXT NOT NULL REFERENCES recurring_rules(id) ON DELETE CASCADE,
      scheduled_date TEXT NOT NULL,
      PRIMARY KEY (rule_id, scheduled_date)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS telegram_digest_attempts (
      chat_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      PRIMARY KEY (chat_id, scheduled_date)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS telegram_member_names (
      chat_id TEXT PRIMARY KEY, name TEXT NOT NULL
    ) STRICT;
  `);

  const tasks = recordStore<StoredTask>(db, 'tasks', decodeTaskRecord);
  const expenses = recordStore<Expense>(db, 'expenses');
  const rules = recordStore<StoredRule>(db, 'recurring_rules', decodeTaskRecord);
  const markRun = db.prepare(`
    INSERT INTO recurring_runs (rule_id, scheduled_date) VALUES (?, ?)
    ON CONFLICT (rule_id, scheduled_date) DO NOTHING
  `);
  const markDigestAttempt = db.prepare(`
    INSERT INTO telegram_digest_attempts (chat_id, scheduled_date) VALUES (?, ?)
    ON CONFLICT (chat_id, scheduled_date) DO NOTHING
  `);
  const findMemberName = db.prepare('SELECT name FROM telegram_member_names WHERE chat_id = ?');
  const saveMemberName = db.prepare(`
    INSERT INTO telegram_member_names (chat_id, name) VALUES (?, ?)
    ON CONFLICT (chat_id) DO UPDATE SET name = excluded.name
  `);

  function telegramName(chatId: string) {
    const row = findMemberName.get(chatId);
    return row ? String(row.name) : undefined;
  }

  function generateTask(ruleId: string, date: string, task: StoredTask) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const created = Boolean(markRun.run(ruleId, date).changes);
      if (created) tasks.insert(task);
      db.exec('COMMIT');
      return created;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return {
    tasks, expenses, rules, generateTask,
    telegramName,
    rememberTelegramName(chatId: string, name: string) {
      if (telegramName(chatId) !== name) saveMemberName.run(chatId, name);
    },
    claimDigestAttempt: (chatId: string, date: string) => Boolean(markDigestAttempt.run(chatId, date).changes),
    close: () => db.close(),
  };
}

export type PlannerStore = ReturnType<typeof openPlannerStore>;
