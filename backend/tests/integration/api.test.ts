import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../../src/app';

describe('Diya Boutique Backend API Integration', () => {
  it('GET / returns service identification with security headers', async () => {
    const res = await request(app).get('/').set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('Diya Boutique Backend');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('GET /api/health returns healthy ISO timestamp & uptime', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('healthy');
    expect(res.body.data.uptime).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(Date.parse(res.body.data.timestamp))).toBe(false);
  });

  it('rejects unapproved CORS origins with 403', async () => {
    const res = await request(app).get('/').set('Origin', 'https://untrusted.example.com');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CORS_ORIGIN_DENIED');
  });

  it('returns structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 INVALID_JSON for malformed JSON payloads', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Content-Type', 'application/json')
      .send('{broken');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('protects admin routes with 401 when Bearer token is missing or invalid', async () => {
    const endpoints = [
      { method: 'get' as const, path: '/api/auth/me' },
      { method: 'get' as const, path: '/api/customers' },
      { method: 'get' as const, path: '/api/orders' },
      { method: 'get' as const, path: '/api/billing/invoices' },
      { method: 'get' as const, path: '/api/billing/tally/status' },
      { method: 'post' as const, path: '/api/colors' },
      { method: 'post' as const, path: '/api/designs' },
    ];

    for (const ep of endpoints) {
      const res = await request(app)[ep.method](ep.path);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('validates customer order payloads before hitting DB', async () => {
    const res = await request(app).post('/api/orders').send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('serves live 100-shade master palette, collections, and designs when Supabase is configured', async () => {
    const palette = await request(app).get('/api/colors/palette');
    expect(palette.status).toBe(200);
    expect(palette.body.data.totalActiveShades).toBe(100);
    expect(palette.body.data.families).toHaveLength(14);

    const cols = await request(app).get('/api/collections');
    expect(cols.status).toBe(200);
    expect(cols.body.data.total).toBeGreaterThanOrEqual(10);

    const designs = await request(app).get('/api/designs');
    expect(designs.status).toBe(200);
    expect(designs.body.data.total).toBeGreaterThanOrEqual(3);

    const firstDesignId = designs.body.data.items[0].id;
    const bundle = await request(app).get(`/api/designs/${firstDesignId}/recolor-bundle`);
    expect(bundle.status).toBe(200);
    expect(bundle.body.data.assets.main_image_url).toBeTruthy();
    expect(bundle.body.data.activePalette.totalActiveShades).toBe(100);
  });
});
