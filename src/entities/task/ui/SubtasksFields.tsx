import { Check, Plus, X } from 'lucide-react';
import { taskTitleLimit } from '@contracts/task';
import type { Subtask } from '@contracts/task';
import { Button, IconButton } from '@/shared/ui/button';
import { RecordField } from '@/shared/ui/record-dialog';
import styles from '../task-fields.module.css';

type SubtasksFieldsProps = {
  items: readonly Subtask[];
  add: () => void;
  remove: (id: string) => void;
  rename: (id: string, title: string) => void;
  toggle?: (id: string, done: boolean) => void;
};

export function SubtasksFields({ items, add, remove, rename, toggle }: SubtasksFieldsProps) {
  return (
    <fieldset className={styles.fields}>
      <legend>Подзадачи</legend>
      {items.map(({ id, title, done }, index) => (
        <div className={styles.subtask} data-done={toggle && done ? '' : undefined} key={id}>
          <input type="hidden" name="subtaskId" value={id} />
          <input type="hidden" name="subtaskDone" value={String(done)} />
          <RecordField className={styles.subtaskField}>
            {(field) => (
              <div className={styles.control} data-checkable={toggle ? '' : undefined}>
                {toggle && (
                  <label className={styles.mark}>
                    <input
                      type="checkbox"
                      aria-label={`Выполнена: ${title || `подзадача ${index + 1}`}`}
                      checked={done}
                      disabled={!title.trim()}
                      onChange={(event) => toggle(id, event.currentTarget.checked)}
                    />
                    <span className={styles.circle} aria-hidden="true">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                  </label>
                )}
                <input
                  {...field}
                  className={styles.title}
                  name="subtaskTitle"
                  aria-label={`Название подзадачи ${index + 1}`}
                  placeholder="Название подзадачи"
                  required
                  pattern=".*\S.*"
                  maxLength={taskTitleLimit}
                  value={title}
                  onChange={(event) => rename(id, event.currentTarget.value)}
                />
              </div>
            )}
          </RecordField>
          <IconButton className={styles.remove} aria-label={`Удалить подзадачу ${index + 1}`} onClick={() => remove(id)}>
            <X size={17} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <Button variant="secondary" className={styles.add} onClick={add}>
        <Plus size={16} aria-hidden="true" /> Добавить подзадачу
      </Button>
    </fieldset>
  );
}
