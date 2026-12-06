import { useLayoutEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { FieldValidationError } from '@/shared/lib';

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type FieldIssue = { id: string; target: HTMLElement; message: string; focus: boolean };
const fieldSelector = '[data-record-field]';

export function isFormField(element: unknown): element is FormField {
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
    || element instanceof HTMLSelectElement;
}

function visibleControl(field: FormField): HTMLElement {
  if (field instanceof HTMLSelectElement && field.getAttribute('aria-hidden') === 'true') {
    return field.closest(fieldSelector)?.querySelector<HTMLElement>('[role="combobox"]') ?? field;
  }
  return field;
}

export function constraintMessage(field: FormField) {
  const { validity, type } = field;
  if (validity.badInput) return type === 'date' ? 'Укажите корректную дату.' : 'Введите число.';
  if (validity.valueMissing || validity.patternMismatch) {
    if (type === 'date') return 'Укажите дату.';
    if (type === 'select-one') return 'Выберите значение.';
    return 'Заполните это поле.';
  }
  if (validity.rangeOverflow || validity.rangeUnderflow) {
    if (type === 'date') return 'Укажите дату в допустимом диапазоне.';
    if (field instanceof HTMLInputElement && field.min && field.max) {
      return `Введите число от ${field.min} до ${field.max}.`;
    }
  }
  if (validity.stepMismatch && field instanceof HTMLInputElement && field.step === '1') {
    return 'Введите целое число.';
  }
  return field.validationMessage;
}

export function useRecordValidation() {
  const [fieldIssue, setFieldIssue] = useState<FieldIssue | null>(null);

  useLayoutEffect(() => {
    if (!fieldIssue?.focus) return;
    const { target } = fieldIssue;
    target.focus({ preventScroll: true });
    target.closest(fieldSelector)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [fieldIssue]);

  function showFieldError(field: FormField, message: string, focus = true) {
    const target = visibleControl(field);
    if (!target.id) {
      if (focus) target.focus();
      return false;
    }
    setFieldIssue({ id: target.id, target, message, focus });
    return true;
  }

  function check(form: HTMLFormElement) {
    setFieldIssue(null);
    const field = Array.from(form.elements).find((element): element is FormField =>
      isFormField(element) && element.willValidate && !element.validity.valid);
    if (!field) return null;

    const message = constraintMessage(field);
    return { fallback: showFieldError(field, message) ? '' : message };
  }

  function showNamedError(form: HTMLFormElement, error: FieldValidationError) {
    const field = Array.from(form.elements).filter(isFormField)
      .filter(({ name }) => name === error.fieldName)[error.index];
    return field !== undefined && showFieldError(field, error.message);
  }

  function clearOnEdit(event: FormEvent<HTMLFormElement>) {
    if (fieldIssue && isFormField(event.target) && visibleControl(event.target) === fieldIssue.target) {
      setFieldIssue(null);
    }
  }

  return { fieldIssue, check, showNamedError, showFieldError, clearOnEdit };
}
