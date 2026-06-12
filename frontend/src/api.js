const BASE = import.meta.env.VITE_API_URL ?? '/api';

async function request(path, options = {}) {
  const access = localStorage.getItem('access_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(access ? { Authorization: `Bearer ${access}` } : {}),
    ...(options.headers || {}),
  };

  let res = await fetch(BASE + path, { ...options, headers });

  if (res.status === 401) {
    const refresh = localStorage.getItem('refresh_token');
    if (refresh) {
      const refreshRes = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (refreshRes.ok) {
        const { access_token } = await refreshRes.json();
        localStorage.setItem('access_token', access_token);
        headers.Authorization = `Bearer ${access_token}`;
        res = await fetch(BASE + path, { ...options, headers });
      } else {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        return;
      }
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Error ${res.status}`);
  }

  return res.json();
}

async function uploadFile(path, file) {
  const access = localStorage.getItem('access_token');
  const form = new FormData();
  form.append('avatar', file);
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: access ? { Authorization: `Bearer ${access}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Error ${res.status}`);
  }
  return res.json();
}

export const api = {
  auth: {
    login:          (d) => request('/auth/login',           { method: 'POST', body: JSON.stringify(d) }),
    logout:         (d) => request('/auth/logout',          { method: 'POST', body: JSON.stringify(d) }),
    forgotPassword: (d) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(d) }),
    resetPassword:  (d) => request('/auth/reset-password',  { method: 'POST', body: JSON.stringify(d) }),
  },
  users: {
    me:           ()        => request('/users/me'),
    updateMe:     (d)       => request('/users/me',         { method: 'PUT',    body: JSON.stringify(d) }),
    uploadAvatar: (file)    => uploadFile('/uploads/avatar', file),
    list:         ()        => request('/users'),
    create:       (d)       => request('/users',            { method: 'POST',   body: JSON.stringify(d) }),
    update:       (id, d)   => request(`/users/${id}`,      { method: 'PUT',    body: JSON.stringify(d) }),
    delete:       (id)      => request(`/users/${id}`,      { method: 'DELETE' }),
  },
  persons: {
    list:         ()        => request('/persons'),
    get:          (id)      => request(`/persons/${id}`),
    create:       (d)       => request('/persons',          { method: 'POST',   body: JSON.stringify(d) }),
    update:       (id, d)   => request(`/persons/${id}`,    { method: 'PUT',    body: JSON.stringify(d) }),
    delete:       (id)      => request(`/persons/${id}`,    { method: 'DELETE' }),
    uploadAvatar: (file)    => uploadFile('/uploads/avatar', file),
  },
  organizations: {
    list:   ()      => request('/organizations'),
    get:    (id)    => request(`/organizations/${id}`),
    create: (d)     => request('/organizations',            { method: 'POST',   body: JSON.stringify(d) }),
    update: (id, d) => request(`/organizations/${id}`,      { method: 'PUT',    body: JSON.stringify(d) }),
    delete: (id)    => request(`/organizations/${id}`,      { method: 'DELETE' }),
  },
  activities: {
    list:   (params) => { const qs = new URLSearchParams(params).toString(); return request(`/activities${qs ? '?' + qs : ''}`); },
    get:    (id)     => request(`/activities/${id}`),
    create: (d)      => request('/activities',              { method: 'POST',   body: JSON.stringify(d) }),
    update: (id, d)  => request(`/activities/${id}`,        { method: 'PUT',    body: JSON.stringify(d) }),
    delete: (id)     => request(`/activities/${id}`,        { method: 'DELETE' }),
  },
};
