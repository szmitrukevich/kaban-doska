import { ArrowDown, ArrowUp, SlidersHorizontal, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { Assignee } from '@contracts/task';
import { priorityOptions } from '@/entities/task';
import { Button, IconButton } from '@/shared/ui/button';
import { RecordField, recordDialogStyles } from '@/shared/ui/record-dialog';
import { Select } from '@/shared/ui/select';
import type { DueFilter, SortField, TaskFilters } from '../model/task-view';
import styles from '../task-filters.module.css';

type TaskFiltersDialogProps = {
  values: TaskFilters;
  assignees: readonly Assignee[];
  activeSettings: number;
  onChange: <Key extends keyof TaskFilters>(key: Key, value: TaskFilters[Key]) => void;
  onSort: (field: SortField) => void;
  onReset: () => void;
};

const sortFields = [
  { field: 'createdAt', label: 'По дате создания' },
  { field: 'assignee', label: 'По исполнителю' },
  { field: 'priority', label: 'По приоритету' },
  { field: 'dueDate', label: 'По сроку' },
] satisfies ReadonlyArray<{ field: SortField; label: string }>;

const priorityFilterOptions = [{ value: 'all', label: 'Все приоритеты' }, ...priorityOptions] as const;
const dueFilterOptions = [
  { value: 'all', label: 'Все сроки' },
  { value: 'overdue', label: 'Просрочено' },
  { value: 'today', label: 'Сегодня' },
  { value: 'week', label: 'Ближайшие 7 дней' },
  { value: 'none', label: 'Без срока' },
] satisfies readonly { value: DueFilter; label: string }[];

export function TaskFiltersDialog({
  values, assignees, activeSettings, onChange, onSort, onReset,
}: TaskFiltersDialogProps) {
  const SortArrow = values.direction === 'asc' ? ArrowUp : ArrowDown;
  const sortDirection = values.direction === 'asc' ? 'по возрастанию' : 'по убыванию';

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="secondary" data-task-filters-trigger>
          <SlidersHorizontal size={17} aria-hidden="true" /> Фильтры
          {activeSettings > 0 && <span className={styles.count}>{activeSettings}</span>}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={recordDialogStyles.overlay} />
        <Dialog.Content className={recordDialogStyles.dialog} aria-describedby={undefined}>
          <div className={recordDialogStyles.header}>
            <Dialog.Title className={recordDialogStyles.title}>Фильтры и сортировка</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton aria-label="Закрыть фильтры">
                <X size={20} aria-hidden="true" />
              </IconButton>
            </Dialog.Close>
          </div>
          <div className={recordDialogStyles.fields}>
            <RecordField label="Исполнитель">
              {(field) => (
                <Select
                  {...field}
                  value={values.assignee}
                  onValueChange={(value) => onChange('assignee', value)}
                  options={[
                    { value: 'all', label: 'Все исполнители' },
                    { value: 'none', label: 'Без исполнителя' },
                    ...assignees.map(({ id, name }) => ({ value: id, label: name })),
                  ]}
                />
              )}
            </RecordField>
            <RecordField label="Приоритет">
              {(field) => (
                <Select
                  {...field}
                  value={values.priority}
                  onValueChange={(value) => onChange('priority', value)}
                  options={priorityFilterOptions}
                />
              )}
            </RecordField>
            <RecordField label="Выполнить до">
              {(field) => (
                <Select
                  {...field}
                  value={values.due}
                  onValueChange={(value) => onChange('due', value)}
                  options={dueFilterOptions}
                />
              )}
            </RecordField>
            <fieldset className={styles.sort}>
              <legend>Сортировка</legend>
              <div className={styles.sortOptions}>
                {sortFields.map(({ field, label }) => {
                  const selected = field === values.sort;
                  return (
                    <Button
                      key={field}
                      variant="secondary"
                      className={styles.sortOption}
                      aria-pressed={selected}
                      aria-label={selected ? `${label}, ${sortDirection}` : label}
                      onClick={() => onSort(field)}
                    >
                      {label}
                      {selected && <SortArrow size={16} aria-hidden="true" />}
                    </Button>
                  );
                })}
              </div>
            </fieldset>
          </div>
          <div className={recordDialogStyles.footer}>
            <Button variant="secondary" disabled={!activeSettings} onClick={onReset}>
              Сбросить
            </Button>
            <div className={recordDialogStyles.actions}>
              <Dialog.Close asChild>
                <Button variant="primary">Готово</Button>
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
