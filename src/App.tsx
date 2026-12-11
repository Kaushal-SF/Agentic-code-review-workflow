import { useState } from 'react';
import { AddUserForm } from './components/AddUserForm';
import { DemoControls } from './components/DemoControls';
import { ProjectList } from './components/ProjectList';
import { TeamStats } from './components/TeamStats';
import { UserDetails } from './components/UserDetails';
import { UserList } from './components/UserList';

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="app">
      <header>
        <h1>Team Directory</h1>
        <TeamStats refreshKey={refreshKey} />
      </header>
      <main>
        <AddUserForm onCreated={() => setRefreshKey((k) => k + 1)} />
        <UserList refreshKey={refreshKey} onSelect={setSelectedId} />
        <UserDetails userId={selectedId} />
        <ProjectList />
      </main>
      <DemoControls />
    </div>
  );
}
