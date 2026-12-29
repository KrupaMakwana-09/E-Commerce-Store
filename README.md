
# 👗 Select Dresses – Premium Fashion E-Commerce Store

<p align="center">
  <strong>Your Style, Your Choice, Your Fashion Destination.</strong>
</p>

<p align="center">
  A modern, responsive and full-stack e-commerce platform for women's fashion and kids' clothing.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-E--Commerce-purple" />
  <img src="https://img.shields.io/badge/Frontend-React-blue" />
  <img src="https://img.shields.io/badge/Backend-Node.js-green" />
  <img src="https://img.shields.io/badge/Stack-React%20%7C%20Express%20%7C%20MongoDB-8A6D3B" />
</p>

---

## 📌 About the Project

**Select Dresses** is a premium fashion e-commerce website designed to provide customers with a smooth, secure and convenient online shopping experience.

The platform focuses on women's Western wear, ethnic wear and kids' clothing, combining modern UI/UX design with powerful e-commerce functionality.

The project aims to deliver a professional online shopping experience with product browsing, user authentication, shopping cart, secure payments, order management and administrative controls.

## ✨ Key Features

### 🛍️ Customer Features

- Modern and responsive homepage.
- Premium fashion product collections.
- Product browsing and product details.
- Product search and filtering.
- Shopping cart management.
- User registration and login.
- Secure JWT-based authentication.
- Checkout and order placement.
- Razorpay payment integration.
- Order management and tracking.
- Newsletter subscription.
- Email notifications.
- Contact and customer inquiry functionality.
- Responsive mobile-friendly interface.

### 👨‍💼 Admin Features

- Admin authentication.
- Product management.
- Order management.
- Customer management.
- Inventory management.
- Dashboard and business overview.

*Admin features should be enabled only where implemented and verified.*

## 🛠️ Technology Stack

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- Responsive UI/UX

### Backend

- Node.js
- Express.js
- REST API
- JWT Authentication
- bcrypt Password Hashing

### Database

- MongoDB
- MongoDB Atlas (configured through the backend environment)

### Payment & Communication

- Razorpay Payment Gateway
- SMTP Email Integration
- Newsletter Subscription

### Development Tools

- Visual Studio Code
- Git & GitHub
- npm
- Postman

## 📂 Project Structure

```text
E-Commerce-Store/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

*Folder structure is illustrative; refer to the actual repository for exact paths.*

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to Project

```bash
cd E-Commerce-Store
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
```

### 4. Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### 5. Configure Environment Variables

Create `server/.env` from `server/.env.example` and set your MongoDB Atlas URI,
JWT secret, and a dedicated admin email/password. Never reuse a customer account
as the admin account. The seed command will refuse to promote an existing customer
or change an existing admin password.

Create `client/.env` from `client/.env.example`. The local API URL should remain:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Only the Razorpay public key may use a `VITE_` variable. Database credentials,
admin passwords, JWT secrets, Razorpay secrets, and SMTP credentials belong only
in the server environment.

### 6. Add the Safe Starter Catalog (Optional)

From `server/`, run:

```bash
npm run seed
```

This is insert-only for products: matching SKUs are left unchanged. It creates
the admin account only if the configured admin email is unused; it does not
promote customers or reset existing admin credentials.

### 7. Start the Backend and Frontend

Open two terminals from the repository root:

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Open the local URL shown by Vite. Verify backend connectivity at
`http://localhost:5000/api/health`.

From PowerShell, run backend tests with `Set-Location server; npm test` and build
the frontend with `Set-Location client; npm run build`.

Razorpay, Cloudinary, SMTP, and newsletter email delivery require valid service
credentials before their external integrations can be exercised.

## 💳 Payment Integration

The project includes Razorpay SDK integration for online payment processing.

Payment functionality is designed to support:

- Payment order creation.
- Secure payment checkout.
- Payment verification.
- Webhook handling.

Use Razorpay test credentials during development.

## 🔐 Security

Security measures include:

- JWT-based authentication.
- Password hashing with bcrypt.
- Environment-based secret management.
- Protected API routes.
- Server-side payment verification.
- Input validation and error handling.

## 📧 Email & Newsletter

Communication functionality includes:

- Customer email notifications.
- Order-related notifications.
- Password reset email functionality.
- Newsletter subscription.
- Contact inquiry handling.

SMTP credentials must be configured before email delivery can work.

## 📸 Screenshots

Add your actual project screenshots here.

| Homepage | Product Collection |
|---|---|
| Add homepage screenshot | Add product screenshot |

| Shopping Cart | Checkout |
|---|---|
| Add cart screenshot | Add checkout screenshot |

## 👩‍💻 Author

**Krupa Makwana**

Project: Select Dresses – E-Commerce Store

## 📄 License

This project is developed for educational and portfolio purposes.

---

<p align="center">
  <strong>SELECT DRESSES</strong><br/>
  Your Fashion. Your Identity. Your Style.
</p>
