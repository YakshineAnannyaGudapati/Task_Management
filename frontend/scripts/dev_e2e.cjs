const axios = require('axios');

(async function run() {
  try {
  const base = process.env.VITE_API_URL || 'http://localhost:4000';
  const api = axios.create({ baseURL: base, withCredentials: true });
  console.log('Using API base URL:', api.defaults.baseURL);
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

    // Sign in
  const signin = await api.post('/auth/signin', { email, password });
  const { user, accessToken } = signin.data;
  console.log('Signed in as:', user.email);

  // attach token
  api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

    // Create project
    const projectResp = await api.post('/projects', {
      name: 'Dev E2E Project',
      description: 'Created by dev script',
      due_date: '2025-12-31'
    });
    console.log('Create project response:', projectResp.status, projectResp.data);
  } catch (err) {
    console.error('E2E script error:', err.response ? (err.response.status + ' ' + JSON.stringify(err.response.data)) : err.message);
    process.exit(1);
  }
})();
