const bcrypt = require('bcryptjs');

async function testBcrypt() {
  const password = 'password123';
  const saltRounds = 10;

  try {
    console.log(`Testing bcrypt with password: '${password}'`);

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    console.log(`Hashed password: '${hashedPassword}'`);

    // Compare the password
    const isMatch = await bcrypt.compare(password, hashedPassword);
    console.log(`Comparison result (password vs hashed): ${isMatch}`);

    // Test with a wrong password
    const isWrongMatch = await bcrypt.compare('wrongpassword', hashedPassword);
    console.log(`Comparison result (wrong password vs hashed): ${isWrongMatch}`);

  } catch (error) {
    console.error('Bcrypt test error:', error);
  }
}

testBcrypt(); 