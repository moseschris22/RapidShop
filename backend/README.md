# 🛒 RapidShop – Backend

## 📌 Project Overview

The RapidShop Backend is a RESTful API developed for a full-stack e-commerce application.

It handles customer authentication, product and category management, shopping cart operations, checkout, order processing, payment integration, and administrator operations.

The backend is developed using Node.js, Express.js, and MongoDB.

---

## 🚀 Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT (JSON Web Token)
- bcryptjs
- Cloudinary
- Multer
- Razorpay
- Helmet
- Express Rate Limit
- dotenv
- CORS

---

## ✨ Backend Features

### 👤 Authentication and Authorization

- Customer registration.
- Customer login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected API routes.
- Role-based access control for customers and administrators.
- Customer profile retrieval and updates.
- Delivery address management.

### 📦 Product Management

- Create products.
- Retrieve all products.
- Retrieve individual product details.
- Update products.
- Delete products.
- Product search.
- Category filtering.
- Product sorting.
- Stock quantity management.

### 🗂️ Category Management

- Create categories.
- Retrieve categories.
- Retrieve individual categories.
- Update categories.
- Delete categories.
- Prevent duplicate category creation.

### 🛒 Shopping Cart

- Add products to cart.
- Retrieve customer cart.
- Update product quantities.
- Remove products from cart.
- Validate product availability.
- Validate stock quantities.
- Clear cart.
- Support selected-product checkout.

### 📋 Order Management

- Checkout and order creation.
- Shipping address validation.
- Cash on Delivery.
- Customer order history.
- Order details retrieval.
- Admin order listing.
- Update order status.
- Stock management during order processing.

### 💳 Payment Integration

- Razorpay test payment integration.
- Create Razorpay payment orders.
- Verify payment transactions.
- Handle payment success and failure.
- Track payment status.
- Support Cash on Delivery.

### 🖼️ Image Upload

- Multer handles incoming image uploads.
- Cloudinary stores product images.
- Product records store Cloudinary image URLs.

### 🛡️ Security and Error Handling

- Password hashing.
- JWT authentication.
- Role-based authorization.
- Input validation.
- Centralized error handling.
- Helmet security headers.
- API rate limiting.
- CORS configuration.
- Environment variable protection.

---

## 📂 Project Structure

```text
backend/
│
├── config/
│   └── db.js
│
├── controllers/
│
├── middleware/
│
├── models/
│
├── routes/
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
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
- Visual Studio Code
- Postman

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Backend Folder

```bash
cd RapidShop/backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the following variables:

```env
PORT=3000

MONGO_URL=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

FRONTEND_URL=http://localhost:5173,http://localhost:4173

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Replace the placeholder values with your actual credentials.

**Important:**
- Never upload the actual `.env` file to GitHub.
- Keep database credentials and API secrets private.
- Use `.env.example` as a reference when configuring the application.

### 5. Start the Backend Server

For normal execution:

```bash
npm start
```

For development with automatic server restarting:

```bash
npm run dev
```

The backend server runs at:

```text
http://localhost:3000
```

---

## 🔗 API Documentation

Base URL:

```text
http://localhost:3000/api
```

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a customer |
| POST | `/auth/login` | Login |
| GET | `/auth/profile` | Retrieve customer profile |
| PUT | `/auth/profile` | Update customer profile |

### Category APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/categories` | Create category |
| GET | `/categories` | Retrieve all categories |
| GET | `/categories/:id` | Retrieve category |
| PUT | `/categories/:id` | Update category |
| DELETE | `/categories/:id` | Delete category |

### Product APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/products` | Create product |
| GET | `/products` | Retrieve products |
| GET | `/products/:id` | Retrieve product details |
| PUT | `/products/:id` | Update product |
| DELETE | `/products/:id` | Delete product |

### Cart APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart` | Retrieve customer cart |
| POST | `/cart` | Add product to cart |
| PUT | `/cart/:productId` | Update cart quantity |
| DELETE | `/cart/:productId` | Remove product from cart |
| DELETE | `/cart` | Clear cart |

### Order APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders/checkout` | Create an order |
| GET | `/orders/my-orders` | Retrieve customer orders |
| GET | `/orders/admin/all` | Retrieve all orders |
| PATCH | `/orders/admin/:id/status` | Update order status |

### Payment APIs

The payment module supports Razorpay test integration, including payment order creation, verification, and failure handling.

### Important

- The endpoint table is a documentation overview. Confirm the HTTP methods and route paths against the actual backend route files before relying on it.
- Protected endpoints require a valid JWT token.
- Administrator endpoints require administrator authorization.
- Image upload and payment requests may require specific multipart/form-data or JSON payloads.

---

## 🔐 Authentication

RapidShop uses JSON Web Tokens (JWT) to authenticate users.

After successful login, the backend generates an authentication token.

Protected requests must include the token in the Authorization header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Role-based middleware restricts administrator operations to authorized admin accounts.

---

## 🗄️ Database

RapidShop uses MongoDB with Mongoose.

The main database collections are:

| Collection | Purpose |
|---|---|
| User | Stores customer and administrator information |
| Product | Stores product information and stock |
| Category | Stores product categories |
| Cart | Stores customer cart information |
| Order | Stores order and payment information |

---

## 🖼️ Cloudinary Image Upload

Cloudinary is used for storing product images.

Multer handles image uploads received by the backend.

The uploaded images are stored in Cloudinary, and the resulting image URLs are saved with product information in MongoDB.

---

## 💳 Razorpay Payment Integration

RapidShop includes Razorpay test payment integration.

The backend supports:

1. Creating Razorpay payment orders.
2. Verifying payment responses.
3. Handling failed payment attempts.
4. Updating payment status.
5. Supporting Cash on Delivery.

**Note:** Razorpay test credentials are used for testing. Live payments require production credentials and additional production configuration.

---

## 🧪 API Testing

Postman is used to test and verify the backend REST APIs.

The following modules are covered:

- Customer registration and login.
- Authentication and authorization.
- Product CRUD operations.
- Category CRUD operations.
- Cart operations.
- Checkout and order creation.
- Payment processing and verification.
- Customer order history.
- Administrator order management.
- Profile management.

---

## ▶️ Available npm Commands

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm start` | Start the backend server |
| `npm run dev` | Start the development server using Nodemon |

---

## ⚠️ Known Limitations

- Gmail-based forgot-password functionality is planned for future implementation.
- Razorpay is configured for test payments; live payment configuration is pending.
- Production deployment is pending.

---

## 🔮 Future Enhancements

- Gmail-based password recovery.
- Additional API security improvements.
- Production deployment.
- Further performance optimization.

---

## 🎯 Project Objective

The objective of the RapidShop Backend is to develop a secure and reliable REST API that supports a complete e-commerce application.

The project demonstrates practical implementation of Node.js, Express.js, MongoDB, authentication, authorization, database management, image uploads, payment integration, and REST API development.