
# 🛒 RapidShop – Full-Stack E-Commerce Application

RapidShop is a full-stack e-commerce web application that provides customers with a simple and convenient online shopping experience. Customers can browse products, explore categories, manage their shopping carts, and place orders.

The application also includes an admin dashboard that allows administrators to manage products, categories, and customer orders.

The project is developed using React.js, Node.js, Express.js, and MongoDB.

---

## 📌 Project Overview

RapidShop provides two main types of users:

- **Customer:** Can browse products, manage their cart, place orders, view order history, and update profile information.
- **Admin:** Can manage products, categories, and customer orders through a protected admin dashboard.

---

## 🚀 Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

### Tools and Services
- Visual Studio Code
- Postman
- Git and GitHub
- MongoDB Atlas
- Cloudinary
- Multer

---

## ✨ Features

### 👤 Customer Features

- Customer registration and login.
- Secure authentication using JWT.
- Browse available products.
- View product details.
- Search and filter products.
- Browse product categories.
- Add products to shopping cart.
- Update product quantities.
- Remove products from cart.
- Select products for checkout.
- Enter delivery information.
- Cash on Delivery payment option.
- Place orders and receive order confirmation.
- View order history.
- View and update personal profile.

### 🔐 Admin Features

- Secure admin login.
- Role-based access control.
- Admin dashboard.
- Manage products (Add, View, Update, Delete).
- Upload product images using Cloudinary.
- Manage product categories.
- View customer orders.
- Update order status.
- Access protected admin routes.

### 🛡️ Security Features

- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected API routes.
- Role-based authorization.
- Input validation.
- Error handling.

---

## 📂 Project Structure

```text
RapidShop/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/
│   │   └── ...
│   ├── package.json
│   └── ...
│
└── README.md
```

*Note: This is an illustrative structure. Actual files and folders may differ.*

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- MongoDB Atlas account or MongoDB installation
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Project Folder

```bash
cd RapidShop
```

### 3. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Install the required dependencies:

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the required environment variables:

```env
PORT=3000
MONGO_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Use the exact variable names required by your backend configuration.

**Important:** Never upload your actual `.env` file or secret credentials to GitHub.

### 5. Start the Backend Server

```bash
npm start
```

The backend server runs at:

```text
http://localhost:3000
```

If your backend uses a different start script, use the command defined in its `package.json`.

### 6. Frontend Setup

Open a new terminal and navigate to the frontend folder:

```bash
cd RapidShop/frontend
```

Install frontend dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend development server normally runs at:

```text
http://localhost:5173
```

Keep both frontend and backend servers running while using the application.

---

## 🔗 Backend API Overview

Backend Base URL:

```text
http://localhost:3000
```

| Module | Endpoint | Description |
|---|---|---|
| Authentication | `/api/auth/register` | Register a customer |
| Authentication | `/api/auth/login` | Login |
| Authentication | `/api/auth/profile` | Retrieve customer profile |
| Authentication | `/api/auth/profile` | Update customer profile |
| Categories | `/api/categories` | Manage categories |
| Products | `/api/products` | Manage products |
| Cart | `/api/cart` | Manage shopping cart |
| Orders | `/api/orders/checkout` | Place an order |
| Orders | `/api/orders/my-orders` | View customer orders |
| Admin Orders | `/api/orders/admin/all` | View all orders |
| Admin Orders | `/api/orders/admin/:id/status` | Update order status |

Protected endpoints require a valid JWT token.

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

For complete API details, refer to the backend documentation.

---

## 🗄️ Database

RapidShop uses MongoDB with Mongoose for database management.

The application contains the following main collections:

| Collection | Purpose |
|---|---|
| User | Stores customer and administrator information |
| Product | Stores product details |
| Category | Stores product categories |
| Cart | Stores customer shopping cart information |
| Order | Stores customer order details |

---

## 🖼️ Image Management

Cloudinary is used for product image storage and management.

Multer handles incoming image uploads, and the uploaded images are stored in Cloudinary. The resulting image URLs are associated with product records.

---

## 🧪 Testing

Postman is used to test the backend REST APIs.

The application includes testing of:

- Customer registration and login.
- JWT authentication.
- Customer and admin authorization.
- Product and category management.
- Shopping cart operations.
- Checkout and order creation.
- Customer order history.
- Admin order management.
- Profile retrieval and updates.

---

## ⚠️ Known Limitations

- **Online Payment:** Online payment gateway integration has not yet been implemented. Cash on Delivery is currently supported.
- **Forgot Password:** Gmail-based password recovery is planned for future implementation.
- **Deployment:** Production deployment is not yet documented.

---

## 🔮 Future Enhancements

- Online payment gateway integration.
- Gmail-based password recovery.
- Product reviews and ratings.
- Production deployment.
- Additional customer account features.

---

## 🎯 Project Objective

The main objective of RapidShop is to develop a complete full-stack e-commerce application while implementing frontend development, backend development, database management, REST API integration, authentication, authorization, and application security.

---

## 👨‍💻 Conclusion

RapidShop demonstrates the development of a full-stack e-commerce platform using modern web technologies.

The application provides essential online shopping functionality for customers and product and order management capabilities for administrators.

It also demonstrates practical implementation of React.js, Node.js, Express.js, MongoDB, JWT authentication, and frontend-backend integration.
