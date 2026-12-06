import { useRef, useState } from 'react';

const minimumSpaceBelow = 112;

export function useSelectMenuPosition() {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [canFlip, setCanFlip] = useState(false);

  function onOpenChange(open: boolean) {
    const trigger = triggerRef.current;
    if (!open || !trigger) return;

    const viewport = window.visualViewport;
    const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
    setCanFlip(viewportBottom - trigger.getBoundingClientRect().bottom < minimumSpaceBelow);
  }

  return { triggerRef, canFlip, onOpenChange };
}
