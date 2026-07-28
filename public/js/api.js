const api = {
  async _request(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await res.json() : null;
    if (!res.ok) {
      throw new Error((body && body.error) || `Request failed (${res.status})`);
    }
    return body;
  },

  categories: {
    list: () => api._request('/api/categories'),
    create: (data) => api._request('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => api._request(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => api._request(`/api/categories/${id}`, { method: 'DELETE' })
  },

  entries: {
    list: (params = {}) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
      return api._request(`/api/entries?${qs.toString()}`);
    },
    create: (data) => api._request('/api/entries', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => api._request(`/api/entries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => api._request(`/api/entries/${id}`, { method: 'DELETE' })
  },

  reports: {
    summary: (params = {}) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
      return api._request(`/api/reports/summary?${qs.toString()}`);
    }
  }
};
