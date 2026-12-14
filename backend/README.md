# E-Commerce Application
## Project Overview
The E-Commerce Application is a web-based shopping platform that allows customers to browse products, manage their shopping carts, and place orders online.
The application also provides an admin panel to manage products, categories, and customer orders.
## Technologies Used
### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt for password hashing
### Frontend
- React.js
### Tools
- Visual Studio Code
- Postman
- Git and GitHub
- MongoDB Atlas
- Cloudinary
## Project Features
### Customer Features
- Customer registration and login.
- Secure authentication using JWT.
- Browse available products.
- View product details.
- Search and filter products.
- View product categories.
- Add products to shopping cart.
- Update product quantities in cart.
- Remove products from cart.
- Checkout and place orders.
- Cash on Delivery payment option.
- View order history.
### Admin Features
- Secure admin authentication.
- Role-based access control.
- Manage product details.
- Add, update, and delete products.
- Manage product categories.
- View customer orders.
- Update order status.
- Access protected admin routes.
### Security Features
- Password hashing.
- JWT authentication.
- Input validation.
- Protected routes.
- Role-based authorization.
- Error handling.
## Installation and Setup
### 1. Clone the Repository
```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```
### 2. Navigate to the Project Folder
```bash
cd E-Commerce-Backend
```
### 3. Install Dependencies
```bash
npm install
```
### 4. Configure Environment Variables
Create a `.env` file in the project root directory.
Add the required environment variables:
```env
PORT=3000
MONGO_URI=YOUR_MONGODB_CONNECTION_STRING
JWT_SECRET=YOUR_JWT_SECRET
```
Add your actual Cloudinary environment variable names and values as required by your project.
**Important:** Never upload your actual `.env` file to GitHub.
### 5. Start the Server
```bash
npm start
```
If your project uses a different start script, use the command configured in your `package.json`.
### 6. Verify the Server
Open your browser or Postman and visit:
```text
http://localhost:3000
```
The server should return:
```text
APPLICATION IS RUNNING
```
## API Endpoints

**Base URL:** `http://localhost:3000`

### 1. Authentication APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Login user | Public |
| GET | `/api/auth/profile` | Get user profile | Protected |
| GET | `/api/auth/customer-test` | Test customer authorization | Customer |
| GET | `/api/auth/admin-test` | Test admin authorization | Admin |

### 2. Category APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/categories` | Get all categories | Public |
| GET | `/api/categories/:id` | Get category by ID | Public |
| POST | `/api/categories` | Create category | Admin |
| PUT | `/api/categories/:id` | Update category | Admin |
| DELETE | `/api/categories/:id` | Delete category | Admin |

### 3. Product APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/products` | Get all products | Public |
| GET | `/api/products/:id` | Get product by ID | Public |
| POST | `/api/products` | Create product | Admin |
| PUT | `/api/products/:id` | Update product | Admin |
| DELETE | `/api/products/:id` | Delete product | Admin |

### 4. Cart APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/cart/add` | Add product to cart | Protected |
| GET | `/api/cart` | Get customer cart | Protected |
| PUT | `/api/cart/update` | Update cart quantity | Protected |
| DELETE | `/api/cart/remove` | Remove product from cart | Protected |

### 5. Order APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/orders/checkout` | Place an order | Protected |
| GET | `/api/orders/my-orders` | Get customer's orders | Protected |
| GET | `/api/orders/admin/all` | Get all orders | Admin |
| PUT | `/api/orders/admin/:id/status` | Update order status | Admin |

### Authentication

Protected endpoints require a valid JWT token in the request header:

`Authorization: Bearer YOUR_JWT_TOKEN`
Admin endpoints require an authenticated administrator account.
### 5. Order Collection

Stores customer order details, purchased products, shipping information, and payment details.

| Field | Data Type | Description |
|---|---|---|
| user | ObjectId | Reference to the User collection |
| items | Array | Products included in the order |
| items.product | ObjectId | Reference to the Product collection |
| items.quantity | Number | Ordered product quantity (minimum 1) |
| items.price | Number | Product price at the time of ordering |
| totalAmount | Number | Total order amount |
| shippingAddress | Object | Customer's delivery address |
| shippingAddress.fullName | String | Recipient's full name |
| shippingAddress.phone | String | Contact phone number |
| shippingAddress.addressLine | String | Delivery street address |
| shippingAddress.city | String | Delivery city |
| shippingAddress.state | String | Delivery state |
| shippingAddress.postalCode | String | Postal code |
| shippingAddress.country | String | Delivery country |
| paymentMethod | String | `CASH_ON_DELIVERY` or `ONLINE` |
| paymentStatus | String | `PENDING`, `PAID`, `FAILED`, or `REFUNDED` |
| orderStatus | String | `PLACED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, or `CANCELLED` |

**Additional Features:**
- Every order belongs to a registered user.
- An order must contain at least one product.
- Product quantities must be at least 1.
- Prices and total amount cannot be negative.
- Payment status defaults to `PENDING`.
- Order status defaults to `PLACED`.
- Timestamps automatically maintain `createdAt` and `updatedAt`.
## Known Limitations
1. **Online Payment Integration:** Online payment gateway integration is not yet implemented. Currently, Cash on Delivery is supported for checkout.
2. **Frontend:** The React.js frontend is a separate development task and is not yet included in the completed backend documentation.
3. **Deployment:** The application currently requires local environment configuration to run. Production deployment is not yet documented.