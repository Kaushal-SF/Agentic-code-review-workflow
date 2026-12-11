import { request } from './client';

export const ROLES = ['engineer', 'designer', 'manager'] as const;
export type Role = (typeof ROLES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface TeamStats {
  total: number;
  byRole: Partial<Record<Role, number>>;
}

export type NewUser = Omit<User, 'id'>;

export const searchUsers = (query: string) =>
  request<User[]>(`/api/users?q=${encodeURIComponent(query)}`);

export const getUser = (id: string) => request<User>(`/api/users/${id}`);

export const createUser = (user: NewUser) =>
  request<User>('/api/users', { method: 'POST', body: JSON.stringify(user) });

export const deleteUser = (id: string) => request<void>(`/api/users/${id}`, { method: 'DELETE' });

export const getTeamStats = () => request<TeamStats>('/api/stats');
