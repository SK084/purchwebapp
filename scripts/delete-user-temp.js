const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/webapp1')
  .then(async () => {
    console.log('Connected to MongoDB');

    // Define User Schema (replicated from src/models/User.ts for this script)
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

    const result = await User.deleteOne({ email: 'arun@example.com' });
    console.log('User deletion result:', result);
    await mongoose.disconnect();
  })
  .catch(err => {
    console.error('MongoDB connection or deletion error:', err);
    process.exit(1);
  }); 