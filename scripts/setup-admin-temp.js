const fetch = require('node-fetch');

async function setupAdmin() {
  try {
    const response = await fetch('http://localhost:3000/api/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'Admin@123!',
        name: 'Admin User'
      }),
    });

    const data = await response.json();
    console.log('Response:', data);
  } catch (error) {
    console.error('Error:', error);
  }
}

setupAdmin();
