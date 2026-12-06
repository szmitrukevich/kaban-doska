import { CalendarClock, Plus } from 'lucide-react';
import { TaskBoard } from '@/features/task-board';
import { Button } from '@/shared/ui/button';
import { RuleDialog } from './RuleDialog';
import { ScheduleDialog } from './ScheduleDialog';
import { useRecurringPage } from './use-recurring-page';

export function RecurringPage() {
  const {
    scheduleOpen, editor, assignees, rules, scheduleError, pending, scheduleCloseRef,
    restoreScheduleFocus, restoreEditorFocus, openSchedule, closeSchedule, openEditor,
    closeEditor, saveRule, deleteRule, toggleRule,
  } = useRecurringPage();

  return (
    <>
      <TaskBoard board="recurring" title="Регулярные" actions={(
        <>
          <Button variant="secondary" onClick={(event) => openSchedule(event.currentTarget)}>
            <CalendarClock size={17} aria-hidden="true" /> Расписание
          </Button>
          <Button variant="primary" onClick={(event) => openEditor(event.currentTarget)}>
            <Plus size={18} aria-hidden="true" /> Новая регулярка
          </Button>
        </>
      )} />
      {scheduleOpen && (
        <ScheduleDialog
          rules={rules.data} error={rules.error} actionError={scheduleError} pending={rules.isPending}
          updating={pending} closeRef={scheduleCloseRef} onClose={closeSchedule} onRestoreFocus={restoreScheduleFocus}
          onRetry={() => void rules.refetch()} onEdit={openEditor} onToggle={toggleRule}
        />
      )}
      {editor && (
        <RuleDialog
          {...editor} assignees={assignees.data ?? []} onSave={saveRule} onDelete={deleteRule}
          onClose={closeEditor} onRestoreFocus={restoreEditorFocus}
        />
      )}
    </>
  );
}
