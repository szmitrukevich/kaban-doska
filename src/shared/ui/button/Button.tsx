import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './button.module.css';

type ButtonProps = ComponentProps<'button'> & { variant: 'primary' | 'secondary' | 'danger' | 'dangerSolid' };

export function Button({ variant, className, type = 'button', ...props }: ButtonProps) {
  return <button {...props} type={type} className={clsx(styles.button, styles[variant], className)} />;
}

export function IconButton({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return <button {...props} type={type} className={clsx(styles.iconButton, className)} />;
}
