import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Select as RadixSelect } from 'radix-ui';
import type { AriaAttributes } from 'react';
import { useSelectMenuPosition } from './use-select-menu-position';
import styles from './select.module.css';

type SelectProps<Value extends string> = {
  id: string;
  name?: string;
  required?: boolean;
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  options: readonly {
    value: Value;
    label: string;
    Icon?: LucideIcon;
    iconClassName?: string;
  }[];
} & Pick<AriaAttributes, 'aria-invalid' | 'aria-describedby'>;

export function Select<Value extends string>({
  id, options, onValueChange, 'aria-invalid': invalid, 'aria-describedby': describedBy, ...rootProps
}: SelectProps<Value>) {
  const { triggerRef, canFlip, onOpenChange } = useSelectMenuPosition();

  return (
    <RadixSelect.Root {...rootProps} onOpenChange={onOpenChange} onValueChange={(value) => onValueChange?.(value as Value)}>
      <RadixSelect.Trigger
        className={styles.trigger} id={id} ref={triggerRef}
        aria-invalid={invalid} aria-describedby={describedBy}
      >
        <RadixSelect.Value />
        <RadixSelect.Icon asChild>
          <ChevronDown className={styles.icon} size={16} aria-hidden="true" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          className={styles.menu} position="popper" side="bottom" align="start"
          sideOffset={6} collisionPadding={8} avoidCollisions={canFlip}
        >
          <RadixSelect.ScrollUpButton className={styles.scroll}>
            <ChevronUp size={16} aria-hidden="true" />
          </RadixSelect.ScrollUpButton>
          <RadixSelect.Viewport className={styles.options}>
            {options.map(({ value, label, Icon, iconClassName }) => (
              <RadixSelect.Item key={value} value={value} className={styles.option}>
                <RadixSelect.ItemText>
                  <span className={styles.label}>
                    {Icon && <Icon className={iconClassName} size={16} aria-hidden="true" />}
                    <span className={styles.text}>{label}</span>
                  </span>
                </RadixSelect.ItemText>
                <RadixSelect.ItemIndicator asChild>
                  <Check className={styles.check} size={16} aria-hidden="true" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
          <RadixSelect.ScrollDownButton className={styles.scroll}>
            <ChevronDown size={16} aria-hidden="true" />
          </RadixSelect.ScrollDownButton>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
