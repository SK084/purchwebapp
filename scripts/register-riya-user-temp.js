const fetch = require('node-fetch');

async function registerUser() {
  try {
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'riya@example.com',
        password: 'password123',
        name: 'Riya User',
        role: 'user',
      }),
    });

    const result = await response.json();

    if (response.ok) {
      console.log('User riya@example.com registered successfully:', result);
    } else {
      console.error('Error registering user riya@example.com:', result);
    }
  } catch (error) {
    console.error('Fetch error during user registration:', error);
  }
}

registerUser(); 