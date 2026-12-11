import { http, HttpResponse, delay } from 'msw';
import { db } from './db';
import { demoConfig } from './demoConfig';

const isBrowser = typeof window !== 'undefined' && 'serviceWorker' in navigator;

async function latency(ms: number) {
  if (isBrowser && demoConfig.realisticLatency) await delay(ms);
}

function failIfConfigured() {
  if (isBrowser && demoConfig.failAll) {
    return HttpResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const handlers = [
  http.get('/api/users', async ({ request }) => {
    const q = new URL(request.url).searchParams.get('q')?.toLowerCase() ?? '';
    // Short queries are slow, long ones are fast -> responses can arrive out of order.
    await latency(Math.max(200, 1500 - q.length * 400));
    const failed = failIfConfigured();
    if (failed) return failed;
    return HttpResponse.json(db.users.filter((u) => u.name.toLowerCase().includes(q)));
  }),

  http.get('/api/users/:id', async ({ params }) => {
    await latency(400);
    const failed = failIfConfigured();
    if (failed) return failed;
    const user = db.users.find((u) => u.id === params.id);
    return user
      ? HttpResponse.json(user)
      : HttpResponse.json({ error: 'User not found' }, { status: 404 });
  }),

  http.post('/api/users', async ({ request }) => {
    await latency(600);
    const failed = failIfConfigured();
    if (failed) return failed;
    const body = (await request.json()) as Omit<(typeof db.users)[number], 'id'>;
    if (db.users.some((u) => u.email === body.email)) {
      return HttpResponse.json({ error: 'Email is already taken', field: 'email' }, { status: 422 });
    }
    const user = { ...body, id: String(Date.now() + Math.random()) };
    db.users.push(user);
    return HttpResponse.json(user, { status: 201 });
  }),

  http.delete('/api/users/:id', async ({ params }) => {
    await latency(500);
    if (isBrowser && (demoConfig.failAll || demoConfig.failDeletes)) {
      return HttpResponse.json({ error: 'Could not delete user' }, { status: 500 });
    }
    db.users = db.users.filter((u) => u.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/stats', async () => {
    await latency(300);
    const failed = failIfConfigured();
    if (failed) return failed;
    const byRole = db.users.reduce<Record<string, number>>((acc, u) => {
      acc[u.role] = (acc[u.role] ?? 0) + 1;
      return acc;
    }, {});
    return HttpResponse.json({ total: db.users.length, byRole });
  }),
];
