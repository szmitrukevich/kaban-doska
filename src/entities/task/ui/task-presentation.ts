import { ChevronDown, ChevronUp, ChevronsUp, Circle, CircleCheck, CircleDot, OctagonX } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { priorityLabels, priorityValues, taskStatusValues } from '@contracts/task';
import type { Priority, TaskStatus } from '@contracts/task';
import styles from '../task-presentation.module.css';

type Presentation = { label: string; Icon: LucideIcon; iconClassName: string };

export const statusPresentation = {
  new: { label: 'Новая', Icon: Circle, iconClassName: styles.newStatus },
  'in-progress': { label: 'В работе', Icon: CircleDot, iconClassName: styles.inProgress },
  done: { label: 'Готово', Icon: CircleCheck, iconClassName: styles.doneStatus },
} satisfies Record<TaskStatus, Presentation>;

export const priorityPresentation = {
  blocker: { label: priorityLabels.blocker, Icon: OctagonX, iconClassName: styles.blocker },
  critical: { label: priorityLabels.critical, Icon: ChevronsUp, iconClassName: styles.critical },
  major: { label: priorityLabels.major, Icon: ChevronUp, iconClassName: styles.major },
  minor: { label: priorityLabels.minor, Icon: ChevronDown, iconClassName: styles.minor },
} satisfies Record<Priority, Presentation>;

export const taskStatuses = taskStatusValues.map((value) => ({ value, ...statusPresentation[value] }));
export const priorityOptions = priorityValues.map((value) => ({ value, ...priorityPresentation[value] }));
