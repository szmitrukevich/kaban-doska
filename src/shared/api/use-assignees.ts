import { useQuery } from '@tanstack/react-query';
import type { Assignee } from '@contracts/task';
import { api } from './client';

export const assigneesKey = ['assignees'] as const;

export function useAssignees() {
  return useQuery({
    queryKey: assigneesKey,
    queryFn: ({ signal }) => api.get('assignees', { signal }).json<Assignee[]>(),
  });
}
