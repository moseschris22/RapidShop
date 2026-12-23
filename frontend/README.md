# 🛍️ RapidShop – Frontend

## 📌 Project Overview

The RapidShop Frontend is the customer-facing and administrator-facing interface of a full-stack e-commerce application.

It is developed using React.js and Vite and communicates with the backend REST APIs to provide shopping, account management, payment, and administration functionality.

The frontend provides a responsive and user-friendly interface for customers and administrators.

---

## 🚀 Technologies Used

- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- React Router
- Axios

---

## ✨ Frontend Features

### 👤 Customer Features

- Customer registration.
- Customer login and logout.
- Responsive homepage.
- Browse products.
- Browse product categories.
- Product search and filtering.
- Product details page.
- Wishlist management.
- Shopping cart management.
- Update product quantities.
- Select products for checkout.
- Apply coupon codes.
- Delivery address management.
- Checkout and order placement.
- Cash on Delivery.
- Razorpay test payment integration.
- Order confirmation.
- Order history.
- Order tracking.
- Customer profile management.

### 🔐 Admin Features

- Admin login.
- Protected admin routes.
- Admin dashboard.
- Display order and sales summaries.
- Product management.
- Add, edit, and delete products.
- Upload product images.
- Category management.
- Manage product stock.
- Low-stock indicators.
- View customer orders.
- Update order status.

### 🎨 User Interface Features

- Responsive design.
- Reusable React components.
- React Router navigation.
- Loading indicators.
- Empty states.
- Success and error messages.
- Form validation.
- Mobile-friendly layouts.

---

## 📂 Project Structure

```text
frontend/
│
├── public/
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── Footer.jsx
│   │   ├── Navbar.jsx
│   │   └── ProtectedRoute.jsx
│   │
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── CartContext.jsx
│   │
│   ├── layouts/
│   │   ├── AdminLayout.jsx
│   │   └── MainLayout.jsx
│   │
│   ├── pages/
│   │
│   ├── services/
│   │   └── api.js
│   │
│   ├── styles/
│   │
│   ├── App.jsx
│   └── main.jsx
│
├── .env
├── .env.example
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

*Note: The structure is illustrative. Refer to the actual project folders for the complete file structure.*

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Visual Studio Code
- Git

### 1. Navigate to the Frontend Folder

From the project root directory:

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the frontend folder.

Add the following configuration:

```env
VITE_API_URL=http://localhost:3000/api
```

This variable specifies the backend API base URL used by the frontend.

**Important:**
- Use the deployed backend API URL when deploying the application.
- Vite environment variables beginning with `VITE_` are exposed to frontend code.
- Never store passwords, private API keys, or secret credentials in frontend environment variables.

### 4. Start the Development Server

```bash
npm run dev
```

The frontend development server normally runs at:

```text
http://localhost:5173
```

Make sure the backend server is also running.

---

## 🔗 Backend API Integration

The frontend communicates with the backend through REST APIs using Axios and Fetch.

The centralized API configuration is maintained in:

```text
src/services/api.js
```

The API base URL is configured using:

```javascript
import.meta.env.VITE_API_URL
```

Default local backend API URL:

```text
http://localhost:3000/api
```

The frontend uses the backend for:

- Authentication.
- Product and category retrieval.
- Wishlist operations.
- Shopping cart operations.
- Coupon validation.
- Checkout and order creation.
- Payment processing.
- Order history and tracking.
- Customer profile management.
- Administrator operations.

---

## 🧭 Application Pages

### Customer Pages

- Home
- Products
- Category Products
- Product Details
- Login
- Register
- Wishlist
- Cart
- Checkout
- Order Confirmation
- Order History
- Order Tracking
- Profile

### Admin Pages

- Admin Dashboard
- Admin Products
- Admin Categories
- Admin Orders

---

## 🏗️ Production Build

To create an optimized production build, run:

```bash
npm run build
```

Vite generates the production-ready files inside:

```text
dist/
```

### Preview the Production Build

```bash
npm run preview
```

The preview server normally runs at:

```text
http://localhost:4173
```

The backend CORS configuration must allow the frontend origin.

---

## 🧪 Testing

Frontend testing and integration checks cover:

- Customer login and registration.
- Navigation and protected routes.
- Product browsing and search.
- Product details.
- Wishlist operations.
- Cart operations.
- Coupon application.
- Checkout.
- COD and Razorpay test payment flows.
- Order history and tracking.
- Admin product and category management.
- Admin order management.
- Dashboard summaries.
- Responsive layouts.
- API integration and error handling.

---

## ⚠️ Known Limitations

- Gmail-based forgot-password functionality is planned for future implementation.
- Razorpay live payment configuration is pending.
- Production deployment is pending.

---

## 🔮 Future Enhancements

- Gmail-based password recovery interface.
- Product reviews and ratings.
- Additional customer account features.
- Further UI and performance improvements.
- Production deployment.

---

## 🎯 Project Objective

The objective of the RapidShop Frontend is to develop a responsive and user-friendly interface that integrates with the backend REST APIs to deliver a complete e-commerce experience.

The project demonstrates practical implementation of React.js, component-based development, routing, state management, API integration, and responsive web design.