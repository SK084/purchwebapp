const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/webapp1')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Define User Schema
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  role: {
    type: String,
    enum: ['admin', 'user', 'vendor'],
    default: 'user',
  }
}, {
  timestamps: true
});

// Create User model
const User = mongoose.model('User', userSchema);

// Create admin user
async function createAdminUser() {
  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email: 'arun@example.com' });
    if (existingUser) {
      console.log('User already exists');
      process.exit(0);
    }

    // Create new user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const user = new User({
      email: 'arun@example.com',
      password: hashedPassword,
      name: 'Arun',
      role: 'admin'
    });

    await user.save();
    console.log('Admin user created successfully');
  } catch (error) {
    console.error('Error creating user:', error);
  } finally {
    mongoose.disconnect();
  }
}

createAdminUser(); 