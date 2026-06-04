# Food Delivery App

A full-stack food ordering platform built with a Node.js/Express backend and a React/Vite frontend. The app supports users, shop owners, item management, carts, checkout, and order tracking.

## Features

- User authentication with sign in, sign up, and password reset flows
- Browse food items and shops by city
- Search and filter food items
- Cart and checkout flow for customers
- Owner dashboard for managing shops, items, and pending orders
- Order status tracking for users and owners
- Image uploads and cloud storage support

## Tech Stack

- Backend: Node.js, Express, MongoDB, Mongoose
- Frontend: React, Vite, Redux Toolkit, Tailwind CSS
- Integrations: Cloudinary, Razorpay, Nodemailer, Firebase, Multer

## Project Structure

- `Backend/` - Express API, database models, controllers, routes, and utilities
- `Frontend/` - React application, pages, components, hooks, and Redux store

## Prerequisites

- Node.js 18 or newer
- MongoDB connection string
- Cloudinary credentials
- Razorpay credentials
- Email configuration for password reset and notifications

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/manav-070/Food-Delivery-App.git
cd Food-Delivery-App
```

### 2. Install backend dependencies

```bash
cd Backend
npm install
```

### 3. Install frontend dependencies

```bash
cd ../Frontend
npm install
```

### 4. Configure environment variables

Create your backend `.env` file with the required keys for MongoDB, Cloudinary, Razorpay, email, and JWT secrets.

## Running the App

### Backend

```bash
cd Backend
npm run dev
```

The backend runs on port `5000` by default.

### Frontend

```bash
cd Frontend
npm run dev
```

The frontend runs on the Vite dev server, usually on `http://localhost:5173`.

## Available Frontend Routes

- `/` - Home page
- `/signin` - Sign in
- `/signup` - Sign up
- `/forgetpass` - Password reset
- `/add-item` - Add a food item
- `/create-edit` - Create or edit a shop
- `/edit-item/:itemId` - Edit an item
- `/pending-order` - Pending orders view
- `/checkout` - Checkout page

## Notes

- The repository includes both the backend API and the frontend client.
- Keep secrets out of version control by using local `.env` files.
- If you change the backend URL or ports, update the frontend API base configuration accordingly.

## License

No license has been added yet. Add one if you want the project to be public and reusable.
