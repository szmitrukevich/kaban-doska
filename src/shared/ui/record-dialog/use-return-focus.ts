import { useRef } from 'react';

export function useReturnFocus() {
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  function rememberOpener(button: HTMLButtonElement) {
    openerRef.current = button;
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    const opener = openerRef.current;
    (opener?.isConnected ? opener : addButtonRef.current)?.focus();
  }

  return { addButtonRef, rememberOpener, restoreFocus };
}
