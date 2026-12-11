import { useEffect, useState, type FormEvent } from 'react';
import { archiveProject, createProject, getProjects, type Project } from '../api/projects';
import { useAsync } from '../hooks/useAsync';

export function ProjectList() {
  const [refreshKey, setRefreshKey] = useState(0);
  const result = useAsync(() => getProjects(), [refreshKey]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (result.status === 'success') setProjects(result.data);
  }, [result]);

  const handleArchive = async (project: Project) => {
    setProjects((prev) => prev.filter((p) => p.id !== project.id));
    try {
      await archiveProject(project.id);
    } catch (err) {
      console.warn('Archive failed', err);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFormError(null);
    setIsSaving(true);
    try {
      await createProject(name.trim());
      setName('');
      setRefreshKey((k) => k + 1);
    } catch {
      setFormError("Couldn't create the project. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="card full">
      <h2>Projects</h2>
      <form onSubmit={handleCreate}>
        <input aria-label="Project name" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit">{isSaving ? 'Saving…' : 'New project'}</button>
      </form>
      {formError && <p className="error">{formError}</p>}

      {result.status === 'loading' ? (
        <p className="muted">Loading projects…</p>
      ) : result.status === 'error' ? (
        <p className="error">Couldn't load projects.</p>
      ) : projects.length === 0 ? (
        <p className="muted">No active projects.</p>
      ) : (
        <ul>
          {projects.map((project) => (
            <li key={project.id}>
              <span>{project.name}</span>
              <button aria-label={`Archive ${project.name}`} onClick={() => handleArchive(project)}>
                Archive
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
