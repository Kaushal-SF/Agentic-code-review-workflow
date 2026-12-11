export interface DbUser {
  id: string;
  name: string;
  email: string;
  role: 'engineer' | 'designer' | 'manager';
}

const seed: DbUser[] = [
  { id: '1', name: 'Ana Lopez', email: 'ana@example.com', role: 'engineer' },
  { id: '2', name: 'Anand Shah', email: 'anand@example.com', role: 'manager' },
  { id: '3', name: 'Bilal Khan', email: 'bilal@example.com', role: 'designer' },
  { id: '4', name: 'Chen Wei', email: 'chen@example.com', role: 'engineer' },
  { id: '5', name: 'Diana Ross', email: 'diana@example.com', role: 'engineer' },
];

export interface DbProject {
  id: string;
  name: string;
  archived: boolean;
}

const projectSeed: DbProject[] = [
  { id: 'p1', name: 'Website redesign', archived: false },
  { id: 'p2', name: 'Mobile app', archived: false },
  { id: 'p3', name: 'Billing migration', archived: false },
];

export const db = {
  users: [...seed],
  projects: projectSeed.map((p) => ({ ...p })),
  reset() {
    this.users = [...seed];
    this.projects = projectSeed.map((p) => ({ ...p }));
  },
};
