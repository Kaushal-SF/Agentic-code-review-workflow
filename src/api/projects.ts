import { request } from './client';

export interface Project {
  id: string;
  name: string;
  archived: boolean;
}

export const getProjects = () => request<Project[]>('/api/projects');

export const createProject = (name: string) =>
  request<Project>('/api/projects', { method: 'POST', body: JSON.stringify({ name }) });

export const archiveProject = (id: string) =>
  request<void>(`/api/projects/${id}/archive`, { method: 'POST' });
