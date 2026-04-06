# Quick Start Guide

## Prerequisites
- MongoDB running on `localhost:27017` or configured in `.env`
- Node.js installed
- A modern web browser

## Backend Setup (Terminal 1)

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Start the server
npm start
```

Expected output:
```
✅ Database connected successfully
✅ Server running on http://localhost:5000
```

## Frontend Setup (Terminal 2)

### Option A: Using Python (recommended)
```bash
cd frontend
python -m http.server 3000
# Open browser: http://localhost:3000
```

### Option B: Using Node.js
```bash
cd frontend
npx http-server -p 3000
# Open browser: http://localhost:3000
```

## Testing the Application

1. **View Products**: The homepage should display all products (initially empty if no products added)

2. **Add Sample Products** (using curl or Postman):
   ```bash
   curl -X POST http://localhost:5000/api/products \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Laptop",
       "price": 999.99,
       "description": "High-performance laptop",
       "category": "Electronics",
       "stock": 5
     }'
   ```

3. **Add to Cart**: Click "Add to Cart" on any product (stored in browser localStorage)

4. **View Cart**: Navigate to Cart page to see all items

5. **Checkout**: Click "Checkout" to complete purchase

## Common Commands

```bash
# View all products
curl http://localhost:5000/api/products

# Get single product (replace PRODUCT_ID)
curl http://localhost:5000/api/products/PRODUCT_ID

# Check server health
curl http://localhost:5000/health

# Add new product
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Item","price":10,"stock":20}'

# Update product
curl -X PUT http://localhost:5000/api/products/PRODUCT_ID \
  -H "Content-Type: application/json" \
  -d '{"price":15}'

# Delete product
curl -X DELETE http://localhost:5000/api/products/PRODUCT_ID
```

## Port Information

- **Backend API**: http://localhost:5000
- **Frontend**: http://localhost:3000

If these ports are in use, you can change them:
- Backend: Edit `PORT` in `backend/.env`
- Frontend: Change the port in the http-server command

## Data Persistence

- **Products**: Stored in MongoDB
- **Shopping Cart**: Stored in browser localStorage (client-side)
- **Cart data clears**: Only on browser cache clear or manual logout

## Need Help?

See the main [README.md](./README.md) for detailed documentation.
