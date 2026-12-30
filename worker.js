export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === '/api/ads') {
      if (!env.DB) {
        return Response.json({ error: 'DB binding missing' }, { status: 500, headers: corsHeaders });
      }

      if (request.method === 'GET') {
        const { results } = await env.DB
          .prepare('SELECT * FROM ads ORDER BY created_at DESC')
          .all();
        return Response.json(results, { headers: corsHeaders });
      }

      if (request.method === 'POST') {
        const body = await request.json();
        if (!body.title || !body.category || !body.city) {
          return Response.json({ error: 'title, category, city required' }, { status: 400, headers: corsHeaders });
        }
        const id = body.id || crypto.randomUUID();
        const createdAt = new Date().toISOString();

        await env.DB
          .prepare(
            'INSERT INTO ads (id, title, category, city, price, phone, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            id,
            String(body.title),
            String(body.category),
            String(body.city),
            body.price ? String(body.price) : '',
            body.phone ? String(body.phone) : '',
            body.description ? String(body.description) : '',
            createdAt
          )
          .run();

        return Response.json({ id, created_at: createdAt }, { status: 201, headers: corsHeaders });
      }

      if (request.method === 'DELETE') {
        const id = url.searchParams.get('id');
        if (!id) {
          return Response.json({ error: 'Missing id' }, { status: 400, headers: corsHeaders });
        }
        await env.DB.prepare('DELETE FROM ads WHERE id = ?').bind(id).run();
        return Response.json({ deleted: id }, { headers: corsHeaders });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
