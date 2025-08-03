const fetch = require('node-fetch');

async function registerUser() {
  try {
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'stk@example.com',
        password: 'password123',
        name: 'STK User',
        role: 'user',
      }),
    });

    const result = await response.json();

    if (response.ok) {
      console.log('User stk@example.com registered successfully:', result);
    } else {
      console.error('Error registering user stk@example.com:', result);
    }
  } catch (error) {
    console.error('Fetch error during user registration:', error);
  }
}

registerUser(); 