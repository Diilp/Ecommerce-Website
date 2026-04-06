# E-Commerce Application

A simple full-stack e-commerce application built with Node.js, Express, MongoDB, and vanilla JavaScript.

## Project Structure

```
ecommerce/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   │   └── product.js
│   ├── routes/
│   │   └── productRoutes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── app.js
    │   ├── cart.js
    │   └── product.js
    ├── cart.html
    ├── index.html
    └── product.html
```

## Features

- **Product Listing**: View all products with prices and stock information
- **Shopping Cart**: Add/remove products and manage quantities using localStorage
- **Product Details**: View detailed information about each product
- **Error Handling**: Comprehensive error handling on both frontend and backend
- **Input Validation**: Server-side validation for product data
- **Responsive Design**: Mobile-friendly UI

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or remote instance)
- npm or yarn

## Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your MongoDB connection string (if using remote):
   ```
   MONGO_URI=mongodb://your-connection-string
   PORT=5000
   ```

5. Start the server:
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npx nodemon server.js
   ```

The server will run on `http://localhost:5000`

## Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Open `index.html` in your browser or use a local server:
   ```bash
   # Using Python 3
   python -m http.server 3000
   
   # Using Node.js (http-server)
   npx http-server -p 3000
   ```

The frontend will be available from your static host (for example `http://127.0.0.1:5500/frontend/index.html` when using Live Server).

## Deployment Notes

- The frontend now resolves the API base URL at runtime. In local development it uses port `5000`, and in production it defaults to the same origin under `/api`.
- You can override the frontend API base URL by setting `window.__ELECTROSHOP_CONFIG__ = { "api-base-url": "https://your-api-domain/api" }` before loading app scripts, or by adding a `<meta name="electroshop-api-base-url" content="https://your-api-domain/api">` tag.
- Set a strong `JWT_SECRET` before production. The backend now refuses to start in production when the secret is weak/default.
- Set `USE_MOCK_DB=false` in production. The backend now refuses to start in production if mock mode is still enabled.
- Set `CORS_ALLOWED_ORIGINS` to your real frontend domain(s), for example `https://shop.example.com`.
- Configure real SMTP credentials before production so OTP emails are sent normally instead of development preview mode.
- Run `npm run smoke` inside `backend/` before deployment and after deployment. You can also set `SMOKE_TEST_CUSTOMER_EMAIL`, `SMOKE_TEST_CUSTOMER_PASSWORD`, `SMOKE_TEST_ADMIN_EMAIL`, and `SMOKE_TEST_ADMIN_PASSWORD` to verify protected routes too.

## API Endpoints

### Products

- **GET** `/api/products` - Get all products
- **GET** `/api/products/:id` - Get a specific product
- **POST** `/api/products` - Add a new product
  ```json
  {
    "name": "Product Name",
    "price": 29.99,
    "description": "Product description",
    "category": "Category Name",
    "stock": 10
  }
  ```
- **PUT** `/api/products/:id` - Update a product
- **DELETE** `/api/products/:id` - Delete a product

### Health Check

- **GET** `/health` - Check server status

## Error Fixes Applied

✅ Fixed XSS vulnerability in index.html (replaced `innerHTML +=` with secure DOM methods)
✅ Added proper HTML5 structure to all pages
✅ Implemented missing `addToCart()` function
✅ Created complete shopping cart functionality
✅ Added product detail page
✅ Added comprehensive CSS styling
✅ Implemented error handling in API routes
✅ Added input validation for product creation
✅ Added database connection error handling
✅ Created reusable API endpoints (GET single, PUT, DELETE)
✅ Added environment variable configuration
✅ Implemented proper API error responses
✅ Added cart persistence using localStorage
✅ Added request logging middleware
✅ Added 404 and global error handlers

## Database Schema

### Product
```javascript
{
  name: String (required, min 3 chars),
  price: Number (required, >= 0),
  description: String,
  category: String,
  image: String,
  stock: Number (required, >= 0),
  timestamps: true (createdAt, updatedAt)
}
```

## Security Features

- XSS prevention using `textContent` and `escapeHtml()`
- Input validation on both frontend and backend
- CORS enabled for safe cross-origin requests
- MongoDB injection prevention through Mongoose schema validation
- Error messages don't expose sensitive information

## Troubleshooting

**MongoDB connection failed:**
- Ensure MongoDB is running locally or update `MONGO_URI` in `.env`
- Check database connection string syntax

**CORS errors:**
- Ensure the backend CORS is properly configured
- Check that frontend and backend URLs are correct in API calls

**Cart not persisting:**
- Check browser localStorage is enabled
- Clear browser cache if experiencing issues

**Port already in use:**
- Change `PORT` in `.env` file
- Or kill the process using the port

## Future Improvements

- Add user authentication (JWT)
- Implement payment processing
- Add order management system
- Implement product search and filtering
- Add admin dashboard
- Database backup and recovery
- API rate limiting

## License

ISC
