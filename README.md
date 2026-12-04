# Bingo Food Delivery Application

A full-stack, premium online food ordering and delivery management system. This application supports complete workflows for **Customers** (browsing, checkout, Leaflet tracking, ratings), **Shop Owners** (shop setup, menu management, order fulfillment), and **Delivery Riders** (navigation routes, distance-based payout calculation, secure OTP verification).

---

## 🚀 Key Features

### 1. Customer Workflow
- **City-Based Browsing**: Browse restaurants and menus matching the user's geolocated or selected city.
- **Advanced Search & Filters**: Search food items or categories dynamically with instant feedback.
- **Cart & Checkout**: Unified shopping cart with real-time subtotal updates. Checkout support for **Cash on Delivery (COD)** and **Online Payments (Razorpay)**.
- **Live Order Tracking**: Interactive Leaflet maps show the customer their delivery point (🏠), the restaurant (🏪), and the rider's real-time position (🚴) connected by route lines.
- **OTP Verification**: A secure 4-digit delivery validation code is displayed for active orders.
- **Ratings & Reviews**: Leave star ratings and feedback text for completed orders, which updates the shop's average rating shown publicly on cards and pages.

### 2. Shop Owner Portal
- **Shop Management**: Set up a custom restaurant profile, upload logo images (served via Cloudinary), and define address coordinates.
- **Menu Management**: List, update, and remove food items dynamically with price, category, and image settings.
- **Fulfillment Dashboard**: Real-time incoming orders queue to track kitchen status transitions: `Pending` ➡️ `Preparing` ➡️ `Out for Delivery`.

### 3. Delivery Rider Portal
- **Available Assignments**: View nearby orders waiting for pick up, with simulated distances (km) and earnings estimates.
- **Route Tracking**: Custom Leaflet navigation maps displaying restaurant pickup pins, customer destination pins, connecting paths, and the rider's current coordinates.
- **Delivery OTP Validation**: Enter the customer's 4-digit code to securely confirm delivery.
- **Daily Earnings Tracker**: View wallet balance and completed count. **Auto-resets at 12:00 AM (Midnight)** daily.

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite), Redux Toolkit (State Management), Tailwind CSS v4, React Router, Leaflet (Interactive Maps), React Icons, React Spinners.
- **Backend**: Node.js, Express, MongoDB (Odm).
- **Authentication**: JWT sessions stored securely in HttpOnly browser cookies, plus Firebase Google Authentication integration.
- **Integrations**: Cloudinary (Media storage), Razorpay (Payment Gateway SDK), Nodemailer (OTP / transaction mails).

---

## 📂 Project Architecture

```text
Food-Delivery Project/
├── Backend/
│   ├── config/          # Database connection & Razorpay client configuration
│   ├── controllers/     # Authentication, shop, item, and order route controllers
│   ├── middlewares/     # JWT authentication parser (isAuth)
│   ├── models/          # Mongoose Schemas (User, Shop, Item, Order)
│   ├── routes/          # Express route definitions
│   └── utils/           # Cloudinary uploader helpers
└── Frontend/
    ├── public/          # Static assets & placeholder images
    └── src/
        ├── components/  # Navbars, user / owner cards, dashboards, and modal portals
        ├── hookes/      # Custom React hooks (city detection, session checks)
        ├── pages/       # Signin, Signup, Checkout, and Shop Setup templates
        └── redux/       # Redux Toolkit store, user slice, and order tracking slice
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js (v22.12.0 or higher)
- npm or yarn
- MongoDB Database Instance
- Cloudinary Storage Account
- Razorpay API Test Keys

### 1. Clone the Repository
```bash
git clone https://github.com/manav-070/Food-Delivery-App.git
cd Food-Delivery-App
```

### 2. Configure Environment Variables
Create a `.env` file in the `Backend` directory:
```env
PORT=8000
MONGODB_URL="your-mongodb-connection-string"
JWT_SECRET="your-jwt-signing-secret"
EMAIL="your-smtp-email@gmail.com"
APP_PASS="your-smtp-app-password"
CLOUD_NAME="your-cloudinary-name"
CLOUD_APIKEY="your-cloudinary-key"
CLOUD_APISECRET="your-cloudinary-secret"
```

For Render, set the backend root directory to `Backend`, use `npm ci` as the build command, and `npm start` as the start command. Render supplies `PORT`. Set `NODE_ENV=production` and `FRONTEND_URL` to the deployed frontend origin; multiple origins can be comma-separated.

The backend uses `MONGODB_URL` and `JWT_SECRET`. Cloudinary uploads use `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` (the legacy `CLOUD_NAME`, `CLOUD_APIKEY`, and `CLOUD_APISECRET` names are also supported). OTP email requires `EMAIL` and `APP_PASS`. Online payments require `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`; without them, COD remains available.

For the frontend, create `Frontend/.env`:
```env
VITE_API_URL="http://localhost:8000"
VITE_FIREBASE_APIKEY="your-firebase-web-api-key"
```

For deployment, set `VITE_API_URL` to the Render backend URL and `VITE_FIREBASE_APIKEY` for Google sign-in. Other authentication methods use the backend API. Location lookup uses the backend's OpenStreetMap reverse-geocoding endpoint and does not require a frontend geocoding API key.

### 3. Install Dependencies & Start the Servers

**Start the Backend API Server:**
```bash
cd Backend
npm install
npm run dev
```
*The server will initialize on `http://localhost:8000` (or the configured `PORT`).*

**Start the Frontend Dev Server:**
```bash
cd ../Frontend
npm install
npm run dev
```
*Vite will boot the client app on `http://localhost:5173`.*

---

## 🔌 API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /signup` - Register a new account (Customer, Owner, Rider).
- `POST /signin` - Log into an account and set cookies.
- `GET /signout` - Clear session tokens.
- `POST /googleauth` - Firebase OAuth token verification.
- `POST /send-otp` / `POST /verify` / `POST /reset-pass` - Password recovery flow.

### Shop Management (`/api/shop`)
- `POST /create-edit` - Initialize or modify restaurant settings (Multipart/Form-Data image uploads).
- `GET /get-my` - Retrieve own shop profile details.
- `GET /get-by-city/:city` - List open restaurants in a specific city.

### Menu Items (`/api/item`)
- `POST /create` - List a new menu item.
- `PUT /edit/:itemId` - Update item description, image, or pricing.
- `DELETE /delete/:itemId` - Delete item from list.
- `GET /get-by-city/:city` - Query matching food choices in a user's location.

### Orders & Tracking (`/api/order`)
- `POST /create` - Create checkout orders (generates payment context & delivery OTP).
- `POST /verify-payment/:orderId` - Validate Razorpay signature.
- `GET /get-my` - Customer order tracking history.
- `GET /get-shop` - Shop owner order incoming pipeline.
- `PUT /update-status/:orderId` - Shift order state (Pending ➡️ Preparing ➡️ Out for Delivery).
- `PUT /rate/:orderId` - Submit customer star score and reviews.

### Rider Deliveries (`/api/order`)
- `GET /available-deliveries` - Query orders ready for pickup.
- `GET /my-deliveries` - Active rider assignments list.
- `PUT /accept-delivery/:orderId` - Assign rider to a delivery queue.
- `PUT /complete-delivery/:orderId` - Finalize delivery (requires providing client OTP).
- `PUT /update-rider-location/:orderId` - Update live latitude/longitude.
- `GET /today-earnings` - Query daily rider payout details.
