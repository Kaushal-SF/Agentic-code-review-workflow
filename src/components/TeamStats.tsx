import { getTeamStats } from '../api/users';
import { useAsync } from '../hooks/useAsync';

export function TeamStats({ refreshKey }: { refreshKey: number }) {
  const stats = useAsync(() => getTeamStats(), [refreshKey]);

  if (stats.status === 'loading') return <p className="muted">Loading stats…</p>;
  if (stats.status === 'error') return <p className="error">Couldn't load team stats.</p>;

  return (
    <div className="stats">
      <span>
        <strong>{stats.data.total}</strong> people
      </span>
      {Object.entries(stats.data.byRole).map(([role, count]) => (
        <span key={role}>
          {count} {role}s
        </span>
      ))}
    </div>
  );
}
