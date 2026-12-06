import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { FieldValidationError } from '@/shared/lib';
import { constraintMessage, isFormField, useRecordValidation } from './use-record-validation';

export type RecordFieldChange = (data: FormData | null, name: string) => void;

export function useRecordDialog(
  onSave?: (form: FormData) => void | Promise<void>, onFieldChange?: RecordFieldChange,
) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const applying = useRef(false);
  const dateChanges = useRef(new WeakMap<HTMLInputElement, string>());
  const { fieldIssue, check, showNamedError, showFieldError, clearOnEdit } = useRecordValidation();

  async function apply(action: () => void | Promise<void>, form?: HTMLFormElement) {
    if (applying.current) return;
    applying.current = true;
    setPending(true);
    try {
      setError('');
      await action();
    } catch (failure) {
      if (!form || !(failure instanceof FieldValidationError) || !showNamedError(form, failure)) {
        setError(failure instanceof Error ? failure.message : 'Не удалось сохранить изменения.');
      }
    } finally {
      applying.current = false;
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onSave || applying.current) return;
    const form = event.currentTarget;
    const invalid = check(form);
    if (invalid) {
      setError(invalid.fallback);
      return;
    }
    const data = new FormData(form);
    void apply(() => onSave(data), form);
  }

  function change(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!onFieldChange || !isFormField(field) || !field.name || applying.current) {
      clearOnEdit(event);
      return;
    }

    if (field instanceof HTMLInputElement && field.type === 'date') {
      const signature = `${field.value}:${field.validity.valid}`;
      if (dateChanges.current.get(field) === signature) return;
      dateChanges.current.set(field, signature);
    }
    clearOnEdit(event);

    try {
      if (!field.validity.valid) {
        onFieldChange(null, field.name);
        showFieldError(field, constraintMessage(field), false);
        return;
      }
      onFieldChange(new FormData(event.currentTarget), field.name);
    } catch (failure) {
      if (failure instanceof FieldValidationError) {
        showFieldError(field, failure.message, false);
      } else {
        setError(failure instanceof Error ? failure.message : 'Не удалось сохранить изменение.');
      }
    }
  }

  function input(event: FormEvent<HTMLFormElement>) {
    if (event.target instanceof HTMLInputElement && event.target.type === 'date') {
      change(event);
    } else {
      clearOnEdit(event);
    }
  }

  function focusFirstField(event: Event) {
    if (!(event.currentTarget instanceof HTMLElement)) return;
    const firstField = event.currentTarget.querySelector('input');
    if (!firstField) return;

    event.preventDefault();
    firstField.focus();
  }

  return { error, fieldIssue, input, pending, submit, change, apply, focusFirstField };
}
