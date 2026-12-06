import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { RecurringRule, RecurringRuleDraft } from '@contracts/recurring';
import { api, assigneesKey, useAssignees } from '@/shared/api';
import { useReturnFocus } from '@/shared/ui/record-dialog';
import { readRecurringRule } from '../model/recurring-form';

const rulesKey = ['recurring-rules'] as const;
type RuleChange = { id: string; patch: Partial<RecurringRuleDraft> & { active?: boolean } }
  | { id: string; remove: true }
  | { draft: RecurringRuleDraft };

function sendRuleChange(change: RuleChange) {
  if ('draft' in change) return api.post('recurring-rules', { json: change.draft });
  if ('remove' in change) return api.delete(`recurring-rules/${change.id}`);
  return api.patch(`recurring-rules/${change.id}`, { json: change.patch });
}

export function useRecurringPage() {
  const client = useQueryClient();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editor, setEditor] = useState<{ rule?: RecurringRule } | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const scheduleFocus = useReturnFocus();
  const editorFocus = useReturnFocus();
  const assignees = useAssignees();
  const rules = useQuery({
    queryKey: rulesKey,
    queryFn: ({ signal }) => api.get('recurring-rules', { signal }).json<RecurringRule[]>(),
    enabled: scheduleOpen,
    refetchInterval: 30_000,
  });
  const change = useMutation({
    scope: { id: 'recurring-rules' },
    mutationFn: sendRuleChange,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: rulesKey }),
        client.invalidateQueries({ queryKey: assigneesKey }),
      ]);
    },
  });

  function openSchedule(button: HTMLButtonElement) {
    scheduleFocus.rememberOpener(button);
    setScheduleError(null);
    setScheduleOpen(true);
  }

  function closeSchedule() { setScheduleOpen(false); }

  function openEditor(button: HTMLButtonElement, rule?: RecurringRule) {
    editorFocus.rememberOpener(button);
    setEditor({ rule });
  }

  function closeEditor() { setEditor(null); }

  async function saveRule(form: FormData) {
    const draft = readRecurringRule(form);
    const id = editor?.rule?.id;
    await change.mutateAsync(id ? { id, patch: draft } : { draft });
    closeEditor();
  }

  async function deleteRule(id: string) {
    await change.mutateAsync({ id, remove: true });
    closeEditor();
  }

  async function toggleRule(rule: RecurringRule) {
    setScheduleError(null);
    try {
      await change.mutateAsync({ id: rule.id, patch: { active: !rule.active } });
    } catch (error) {
      setScheduleError(error instanceof Error ? error.message : 'Не удалось изменить правило.');
    }
  }

  return {
    scheduleOpen, editor, assignees, rules, scheduleError, pending: change.isPending,
    restoreScheduleFocus: scheduleFocus.restoreFocus, restoreEditorFocus: editorFocus.restoreFocus,
    scheduleCloseRef: editorFocus.addButtonRef,
    openSchedule, closeSchedule, openEditor, closeEditor, saveRule, deleteRule, toggleRule,
  };
}
