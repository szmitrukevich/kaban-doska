import { Columns3, Database, Repeat2, Wallet } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { useEffect } from 'react';
import { ExpensesPage } from '@/pages/expenses';
import { KanbanPage } from '@/pages/kanban';
import { RecurringPage } from '@/pages/recurring';
import { getTelegramWebApp } from '@/shared/lib/telegram-web-app';
import styles from '../workspace.module.css';

const sections = [
  { id: 'kanban', label: 'Текущие', Icon: Columns3, Page: KanbanPage },
  { id: 'recurring', label: 'Регулярные', Icon: Repeat2, Page: RecurringPage },
  { id: 'expenses', label: 'Запланированные траты', Icon: Wallet, Page: ExpensesPage },
] as const;

export function Workspace() {
  useEffect(() => {
    getTelegramWebApp()?.ready();
  }, []);

  return (
    <Tabs.Root defaultValue="kanban">
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <span className={styles.mark}><Columns3 size={22} aria-hidden="true" /></span>
            <span>Планер</span>
          </div>
          <Tabs.List className={styles.tabs} aria-label="Разделы планера">
            {sections.map(({ id, label, Icon }) => (
              <Tabs.Trigger key={id} value={id} className={styles.tab}>
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <p className={styles.storage} title="Данные хранятся в локальной базе">
            <Database size={15} aria-hidden="true" />
            <span>Локально</span>
          </p>
        </div>
      </header>
      <main className={styles.main}>
        {sections.map(({ id, Page }) => (
          <Tabs.Content key={id} value={id} className={styles.panel}>
            <Page />
          </Tabs.Content>
        ))}
      </main>
    </Tabs.Root>
  );
}
