# WedPlan Server — Backend API

WedPlan Server is the backend API for **WedPlan — Wedding Planning Platform**. It provides authentication, database integration, role-based access control, wedding service management, booking operations, and administrative functionality.

## Live Deployment

**Backend API:** https://wedplan-server-b3ex.onrender.com

**Health Check:** https://wedplan-server-b3ex.onrender.com/api/health

**Frontend Website:** https://wedplan-client-pink.vercel.app/

## GitHub Repositories

- **Backend:** https://github.com/fuadcodesDev/wedplan-server
- **Frontend:** https://github.com/fuadcodesDev/wedplan-client

## Technologies

- Node.js
- Express.js
- TypeScript
- MongoDB
- MongoDB Atlas
- Better Auth
- CORS
- dotenv
- Stripe integration
- ImgBB API

## Features

### Authentication and Authorization
- Email and password authentication.
- Google OAuth authentication using Better Auth.
- Customer, Vendor, and Admin roles.
- Protected API routes.
- Session-based authentication.
- User profile management.
- Account blocking support.

### Customer Features
- Retrieve wedding services.
- Create booking requests.
- View booking information.
- Cancel pending bookings.

### Vendor Features
- Create, update, and delete services.
- Upload service images.
- Manage service information.
- View booking requests.
- Accept or reject booking requests.

### Admin Features
- Retrieve dashboard information.
- Manage registered users.
- Block and unblock users.
- View user details.
- Review, approve, and reject services.
- Delete services.
- Retrieve transaction information.

### Additional Features
- MongoDB database integration.
- Image uploads using ImgBB.
- Subscription-related functionality.
- Stripe Checkout and webhook implementation in the codebase.
- API health check endpoint.
- Centralized environment configuration.

**Payment status:** Stripe is not currently configured for the live deployment. Live payment processing has not been verified.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Google OAuth credentials (for Google authentication)
- ImgBB API key (for image uploads)

### 1. Clone the repository

```bash
git clone https://github.com/fuadcodesDev/wedplan-server.git
```

### 2. Navigate to the project

```bash
cd wedplan-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root directory.

Example local development configuration:

```env
PORT=5001
CLIENT_URL=http://localhost:3001

MONGODB_URI=your_mongodb_connection_string

BETTER_AUTH_SECRET=your_secure_auth_secret
BETTER_AUTH_URL=http://localhost:5001

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

IMGBB_API_KEY=your_imgbb_api_key
```

Stripe variables are needed only if the payment integration is configured:

```env
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_PRICE_ID=your_stripe_price_id
```

Never commit actual environment variables or secret values to GitHub.

### 5. Start the development server

```bash
npm run dev
```

The backend runs locally at:

```text
http://localhost:5001
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Compile TypeScript |
| `npm run start` | Start the compiled production server |
| `npm run type-check` | Check TypeScript types without generating build files |

## API Health Check

The backend provides a health check endpoint to verify that the API is running.

**Endpoint:**

```http
GET /api/health
```

**Local URL:**

```text
http://localhost:5001/api/health
```

**Production URL:**

https://wedplan-server-b3ex.onrender.com/api/health

## Database

WedPlan uses MongoDB Atlas for database storage.

The main application data includes:

- **Users:** User authentication, profiles, and account roles.
- **Services:** Wedding service information, pricing, images, vendor references, and approval status.
- **Bookings:** Customer booking requests and booking statuses.
- **Transactions:** Subscription-related transaction information.

Better Auth manages authentication-related user and session data.

## Production Deployment

The backend is deployed using **Render**.

**Production API URL:**

https://wedplan-server-b3ex.onrender.com

### Production Environment Variables

Configure the following variables in the Render dashboard:

```env
CLIENT_URL=https://wedplan-client-pink.vercel.app

MONGODB_URI=your_mongodb_connection_string

BETTER_AUTH_SECRET=your_secure_auth_secret
BETTER_AUTH_URL=https://wedplan-server-b3ex.onrender.com

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

IMGBB_API_KEY=your_imgbb_api_key
```

Configure Stripe variables separately if live payment processing is enabled.

Render provides the production `PORT` environment variable automatically.

### Deployment Configuration

1. Connect the backend GitHub repository to Render.
2. Configure the production environment variables.
3. Set the build command to `npm install && npm run build`.
4. Set the start command to `npm start`.
5. Deploy the application.
6. Verify the API using the health check endpoint.
7. Confirm that CORS and Better Auth trusted origins allow the deployed frontend.

## Security

- Sensitive credentials are stored in environment variables.
- Protected routes require authentication.
- Role-based authorization protects administrative and vendor operations.
- Resource ownership is checked for protected operations.
- Public registration does not allow users to assign themselves the Admin role.
- Stripe payment confirmation is designed to be verified through server-side webhooks.

## Author

Developed as part of **Assignment 9 — Category 004**.

**Project:** WedPlan — Wedding Planning Platform