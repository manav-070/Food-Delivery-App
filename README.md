# Food Delivery App

> A full-stack food ordering platform for customers, shop owners, and delivery workflows.

Food Delivery App is a React + Vite frontend backed by a Node.js/Express API. It includes user authentication, shop management, item management, cart and checkout flows, and order tracking for both users and owners.

## Highlights

- Browse food items and shops by city
- Search and filter items quickly
- Create, edit, and manage shops and food items
- Add items to cart and complete checkout
- Track pending orders for users and owners
- Upload and serve item images
- Keep user sessions through cookies and JWT-based auth
- Store and manage app data with MongoDB

## Tech Stack

- Backend: Node.js, Express, MongoDB, Mongoose
- Frontend: React, Vite, Redux Toolkit, React Router
- Styling: Tailwind CSS
- Integrations: Cloudinary, Razorpay, Nodemailer, Multer

## Project Layout

```text
Food-Delivery Project/
├── Backend/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   └── utils/
└── Frontend/
    ├── src/
    │   ├── components/
    │   ├── hookes/
    │   ├── pages/
    │   └── redux/
    └── public/
```

## Screens In The App

- Home page with city-based browsing and search
- Sign in, sign up, and forgot password pages
- Customer checkout and order history
- Owner dashboard for adding items and checking pending orders
- Item edit screen for updating food details

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- MongoDB connection string
- Cloudinary account for image uploads
- Razorpay account if you want payments enabled

### Clone The Repo

```bash
git clone https://github.com/manav-070/Food-Delivery-App.git
cd Food-Delivery-App
```

### Install Dependencies

Install backend packages:

```bash
cd Backend
npm install
```

Install frontend packages:

```bash
cd ../Frontend
npm install
```

### Configure Environment Variables

Create a backend `.env` file with the values required by your database, auth, email, payment, and image upload services.

## Run The App

Start the backend:

```bash
cd Backend
npm run dev
```

Start the frontend:

```bash
cd Frontend
npm run dev
```

By default, Vite runs on `http://localhost:5173`. The backend uses the port defined in `Backend/index.js` through `PORT`, or `5000` if no environment variable is set.

## Available Routes

- `/` - Home
- `/signin` - Sign in
- `/signup` - Sign up
- `/forgetpass` - Reset password
- `/add-item` - Add food item
- `/create-edit` - Create or edit shop
- `/edit-item/:itemId` - Edit item details
- `/pending-order` - Pending orders for users and owners
- `/checkout` - Checkout page

## Available Scripts

### Backend

- `npm run dev` - Start the Express server with Nodemon

### Frontend

- `npm run dev` - Start the Vite dev server
- `npm run build` - Build the production bundle
- `npm run preview` - Preview the production build
- `npm run lint` - Run ESLint

## Notes

- Keep secrets out of version control by using local `.env` files.
- The project uses cookies for auth, so browser credentials need to be allowed in requests.
- If you change backend or frontend ports, update the matching API URL in the React app.

## License

No license has been added yet. Add one if you want the project to be reusable by others.
