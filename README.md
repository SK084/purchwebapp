# Material Procurement System

A comprehensive web-based system for managing material procurement processes, built with Next.js, MongoDB, and Tailwind CSS.

## Features

- Purchase Order (PO) Management
- Advance Amount Management
- Proforma Invoice (PI) Management
- Full Payment Management
- Material Dispatch Management
- Material Receipt Management
- Supplier Registration
- Comprehensive Reporting System
- Role-based Access Control

## Tech Stack

- **Frontend**: Next.js 14, React 18, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB
- **Authentication**: NextAuth.js
- **Form Handling**: React Hook Form with Zod validation
- **PDF Generation**: jsPDF

## Prerequisites

- Node.js 18.17 or later
- MongoDB instance (local or cloud)
- npm or yarn package manager

## Getting Started

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd material-procurement-system
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

3. Create a `.env.local` file in the root directory with the following variables:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your_nextauth_secret
   ```

4. Run the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## Project Structure

```
src/
├── app/                    # Next.js 14 app directory
├── components/            # Reusable React components
├── lib/                   # Utility functions and database connection
├── models/               # MongoDB models
├── providers/            # React context providers
└── types/                # TypeScript type definitions
```

## Database Schema

The application uses MongoDB with the following main collections:

- Users
- PurchaseOrders
- Suppliers
- AdvancePayments
- ProformaInvoices
- FullPayments
- MaterialDispatches
- MaterialReceipts

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 