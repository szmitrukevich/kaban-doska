import { useState } from 'react';
import type { RecurringRule, Schedule } from '@contracts/recurring';

export function useRuleDialog(rule?: RecurringRule) {
  const [frequency, setFrequency] = useState<Schedule['frequency']>(rule?.schedule.frequency ?? 'daily');
  return { frequency, setFrequency };
}
