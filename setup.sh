#!/bin/bash

# Install dependencies
npm install

# Create necessary directories
mkdir -p src/app/api
mkdir -p src/components
mkdir -p src/lib
mkdir -p src/models
mkdir -p src/providers
mkdir -p src/types
mkdir -p public

# Create .env.local template if it doesn't exist
if [ ! -f .env.local ]; then
  echo "MONGODB_URI=mongodb://localhost:27017/material-procurement" > .env.local
  echo "NEXTAUTH_URL=http://localhost:3000" >> .env.local
  echo "NEXTAUTH_SECRET=your-secret-key-at-least-32-chars-long" >> .env.local
fi

# Initialize git repository if not already initialized
if [ ! -d .git ]; then
  git init
  echo "node_modules" > .gitignore
  echo ".env.local" >> .gitignore
  echo ".next" >> .gitignore
fi

echo "Setup completed successfully!"
echo "Please update the .env.local file with your MongoDB connection string and NextAuth secret"
echo "Run 'npm run dev' to start the development server" 