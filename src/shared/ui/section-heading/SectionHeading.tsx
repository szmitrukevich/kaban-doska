import type { ReactNode } from 'react';
import styles from './section-heading.module.css';

type SectionHeadingProps = {
  title: string;
  summary: string;
  action?: ReactNode;
};

export function SectionHeading({ title, summary, action }: SectionHeadingProps) {
  return (
    <header className={styles.heading}>
      <div>
        <h1>{title}</h1>
        <p>{summary}</p>
      </div>
      {action}
    </header>
  );
}
