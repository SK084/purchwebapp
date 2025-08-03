const readline = require('readline')
const fetch = require('node-fetch')

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

const question = (query) => new Promise((resolve) => rl.question(query, resolve))

async function setupAdmin() {
  try {
    console.log('Material Procurement System - First Admin Setup\n')

    const name = await question('Enter admin name: ')
    const email = await question('Enter admin email: ')
    const password = await question('Enter admin password (min 8 characters, must include uppercase, lowercase, number, and special character): ')

    if (!name || !email || !password) {
      console.error('All fields are required')
      process.exit(1)
    }

    if (password.length < 8) {
      console.error('Password must be at least 8 characters long')
      process.exit(1)
    }

    console.log('\nAttempting to create admin user...')

    const response = await fetch('http://localhost:3000/api/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      if (data.details) {
        console.error('\nValidation errors:')
        if (Array.isArray(data.details)) {
          data.details.forEach(err => {
            console.error(`- ${err.field}: ${err.message}`)
          })
        } else {
          console.error(`- ${data.details}`)
        }
      } else {
        console.error('\nError:', data.error)
      }
      process.exit(1)
    }

    console.log('\nAdmin user created successfully!')
    console.log('You can now sign in at http://localhost:3000/auth/signin')
    console.log('\nUser details:')
    console.log('Email:', email)
    console.log('Role: admin')
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('\nError: Could not connect to the server. Make sure the application is running on port 3000.')
    } else {
      console.error('\nError:', error.message)
    }
    process.exit(1)
  } finally {
    rl.close()
  }
}

setupAdmin() 