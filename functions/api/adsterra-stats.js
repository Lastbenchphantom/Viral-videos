const allowedOrigins = new Set([
  'https://jhalak-admin.mdzakaria-engineer.workers.dev',
  'https://jhalak-admin-preview.mdzakaria-engineer.workers.dev',
]);

function corsHeaders(request) {
  const origin = request.headers.get('origin') || '';
  const isPagesPreview = /^https:\/\/[a-z0-9-]+\.jhalak-5y8\.pages\.dev$/.test(origin);
  const headers = {
    'cache-control': 'no-store',
    'vary': 'Origin, Authorization',
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'Authorization, Content-Type',
  };
  if (allowedOrigins.has(origin) || isPagesPreview || origin === 'https://jhalak-5y8.pages.dev') {
    headers['access-control-allow-origin'] = origin;
  }
  return headers;
}

const json = (body, status = 200, request) =>
  Response.json(body, { status, headers: request ? corsHeaders(request) : { 'cache-control': 'no-store' } });

const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function onRequestGet({ request, env }) {
  const base = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const anon = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const token = env.ADSTERRA_API_TOKEN;
  if (!base || !anon || !token) {
    return json({ error: 'Adsterra API is not configured. Add the server-side ADSTERRA_API_TOKEN secret.' }, 503, request);
  }

  const authorization = request.headers.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) return json({ error: 'Sign in as an administrator.' }, 401, request);

  const userResponse = await fetch(base + '/auth/v1/user', { headers: { apikey: anon, authorization } });
  if (!userResponse.ok) return json({ error: 'Your admin session is invalid or expired.' }, 401, request);

  const adminResponse = await fetch(base + '/rest/v1/rpc/is_admin', {
    method: 'POST',
    headers: { apikey: anon, authorization, 'content-type': 'application/json' },
    body: '{}',
  });
  if (!adminResponse.ok || await adminResponse.json().catch(() => false) !== true) {
    return json({ error: 'Administrator access is required.' }, 403, request);
  }

  const params = new URL(request.url).searchParams;
  const action = params.get('action') || 'stats';
  const upstreamHeaders = { 'X-API-Key': token, Accept: 'application/json' };

  if (action === 'domains') {
    let response, data;
    try {
      response = await fetch('https://api3.adsterratools.com/publisher/domains.json', { headers: upstreamHeaders });
      data = await response.json().catch(() => null);
    } catch {
      return json({ error: 'Could not reach the Adsterra Publisher API.' }, 502, request);
    }
    if (!response.ok) return json({ error: 'Adsterra domains request failed.', provider_status: response.status }, 502, request);
    return json({ data }, 200, request);
  }

  if (action !== 'stats') return json({ error: 'Unsupported action.' }, 400, request);

  const start = params.get('start_date');
  const finish = params.get('finish_date');
  const domain = params.get('domain');
  if (!validDate(start) || !validDate(finish) || finish < start) {
    return json({ error: 'Provide valid start_date and finish_date values.' }, 400, request);
  }
  if (!domain || !/^\d+$/.test(domain)) return json({ error: 'Select a valid Adsterra domain ID.' }, 400, request);

  const url = new URL('https://api3.adsterratools.com/publisher/stats.json');
  url.searchParams.set('domain', domain);
  url.searchParams.set('start_date', start);
  url.searchParams.set('finish_date', finish);
  for (const group of (params.get('group_by') || 'date').split(',').filter(Boolean)) {
    if (!['date', 'placement', 'placement_sub_id', 'country', 'device', 'os', 'browser'].includes(group)) {
      return json({ error: 'Unsupported report grouping.' }, 400, request);
    }
    url.searchParams.append('group_by[]', group);
  }

  let response, data;
  try {
    response = await fetch(url.toString(), { headers: upstreamHeaders });
    data = await response.json().catch(() => null);
  } catch {
    return json({ error: 'Could not reach the Adsterra Publisher API.' }, 502, request);
  }
  if (!response.ok) {
    return json({
      error: 'Adsterra statistics request failed.',
      provider_status: response.status,
      provider_message: typeof data?.message === 'string' ? data.message : undefined,
    }, 502, request);
  }
  return json({ data, source: 'Adsterra Publisher API', start_date: start, finish_date: finish, domain }, 200, request);
}
