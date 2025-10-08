const axios = require('axios');
const api = require('../src/api').default || require('../src/api');

async function run() {
  try {
    console.log('Using API base URL:', api.defaults.baseURL);
    // Seeded admin credentials per backend seeder
    const email = process.env.ADMIN_EMAIL || 'admin@example.com';
    const password = process.env.ADMIN_PASSWORD || 'new@12345';

    // Sign in
    const signin = await api.post('/auth/signin', { email, password });
    const { user, token } = signin.data;
    console.log('Signed in as:', user.email);

    // attach token
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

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
}

run();
