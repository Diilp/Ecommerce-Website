# E-COMMERCE STORE 🛍️

A full-featured e-commerce application built with **Node.js**, **Express**, **MongoDB** (optional), and **Vanilla JavaScript**.

**✨ Features:**
- 📦 Product listing with real-time search
- 🛒 Shopping cart with localStorage persistence
- 💰 Price calculation and checkout
- 📱 Fully responsive mobile design
- 🚀 Works with or without MongoDB
- 🔒 XSS protection and input validation

---

## 🚀 QUICK START (No MongoDB Required!)

### Prerequisites
- **Node.js** (v14 or higher) - [Download](https://nodejs.org)
- **npm** (comes with Node.js)

### 1. Install Dependencies
```bash
cd d:\Desktop\ecommerce\backend
npm install
```

### 2. Start the Server
```bash
npm start
```

You should see:
```
╔════════════════════════════════════════╗
║  🚀 E-COMMERCE SERVER STARTED          ║
╠════════════════════════════════════════╣
║  🌐 Frontend:  http://localhost:5000     ║
║  📡 API:      http://localhost:5000/api/products ║
║  💚 Health:   http://localhost:5000/health        ║
║  🧪 Ready for testing!                 ║
╚════════════════════════════════════════╝
```

### 3. Open in Browser
```
http://localhost:5000
```

**That's it!** 🎉 Your e-commerce store is running!

---

## 📋 Configuration

### Using Mock Database (Default - No MongoDB needed)
The server uses a mock in-memory database by default. This is perfect for testing and development.

**Current `.env` settings:**
```env
USE_MOCK_DB=true      # ✅ Uses in-memory mock database
PORT=5000
NODE_ENV=development
```

### Using MongoDB (Optional)

If you want to use real MongoDB:

1. **Install MongoDB** - [Download](https://www.mongodb.com/try/download/community)

2. **Start MongoDB Service**
   - Windows: `mongod.exe` in MongoDB bin folder
   - Or use MongoDB Atlas (cloud)

3. **Update `.env`**
   ```env
   USE_MOCK_DB=false
   MONGO_URI=mongodb://localhost:27017/ecommerce
   NODE_ENV=development
   ```

4. **Restart the server**
   ```bash
   npm start
   ```

---

## 📁 Project Structure

```
ecommerce/
├── backend/
│   ├── routes/
│   │   └── productRoutes.js    # API endpoints
│   ├── models/
│   │   └── product.js          # Data schema
│   ├── server.js               # Main server file
│   ├── package.json
│   ├── .env                    # Configuration
│   └── .env.example            # Configuration template
│
└── frontend/
    ├── index.html              # Product listing
    ├── cart.html               # Shopping cart
    ├── product.html            # Product details
    ├── css/
    │   └── style.css           # Styling
    └── js/
        ├── app.js              # Home page logic
        ├── cart.js             # Cart management
        └── product.js          # Product page logic
```

---

## 🔌 API Endpoints

### Get All Products
```bash
GET /api/products
```
Response:
```json
[
  {
    "_id": "1",
    "name": "Laptop",
    "price": 999.99,
    "stock": 5,
    "description": "High-performance laptop",
    "category": "Electronics"
  }
]
```

### Get Single Product
```bash
GET /api/products/:id
```

### Add New Product
```bash
POST /api/products
Content-Type: application/json

{
  "name": "Product Name",
  "price": 29.99,
  "stock": 10,
  "description": "Product description",
  "category": "Category Name"
}
```

### Update Product
```bash
PUT /api/products/:id
Content-Type: application/json

{
  "price": 39.99,
  "stock": 15
}
```

### Delete Product
```bash
DELETE /api/products/:id
```

### Server Health Check
```bash
GET /health
```

---

## 🧪 Testing the API

### Using PowerShell (Windows)

**View all products:**
```powershell
Invoke-WebRequest http://localhost:5000/api/products -UseBasicParsing | Select-Object -ExpandProperty Content
```

**Add a new product:**
```powershell
$body = @{
    name = "Wireless Headphones"
    price = 149.99
    stock = 20
    description = "Noise-cancelling headphones"
    category = "Audio"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:5000/api/products" `
  -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body `
  -UseBasicParsing | Select-Object -ExpandProperty Content
```

### Using curl (Git Bash, WSL)

**View all products:**
```bash
curl http://localhost:5000/api/products
```

**Add product:**
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Headphones",
    "price": 149.99,
    "stock": 20,
    "description": "Noise-cancelling headphones",
    "category": "Audio"
  }'
```

---

## 🐛 Troubleshooting

### **Problem: Port 5000 already in use**
```bash
# Change the port in .env
PORT=3000

# Then restart
npm start
```

### **Problem: "Cannot find module" error**
```bash
# Reinstall dependencies
cd backend
npm install
npm start
```

### **Problem: Mock database not working**
Check `.env`:
```bash
USE_MOCK_DB=true
NODE_ENV=development
```

### **Problem: MongoDB connection failed**
Either:
1. Start MongoDB service
2. Or set `USE_MOCK_DB=true` to use mock database

### **Problem: Cannot access http://localhost:5000**
1. Check if the server is running (look for "🚀 E-COMMERCE SERVER STARTED")
2. Make sure port 5000 is not blocked by firewall
3. Try restarting the server

---

## 💡 Tips & Tricks

### Add Sample Products Quickly
Open PowerShell and run this code to add 5 sample products:

```powershell
@(
  @{name="Gaming Mouse"; price=79.99; stock=15; category="Accessories"},
  @{name="USB Hub"; price=49.99; stock=25; category="Accessories"},
  @{name="Monitor Stand"; price=59.99; stock=10; category="Furniture"},
  @{name="Keyboard"; price=129.99; stock=8; category="Accessories"},
  @{name="Desk Lamp"; price=39.99; stock=20; category="Furniture"}
) | ForEach-Object {
  $body = $_ | ConvertTo-Json
  Invoke-WebRequest -Uri "http://localhost:5000/api/products" `
    -Method POST -Headers @{"Content-Type"="application/json"} -Body $body -UseBasicParsing
}
```

### View Developer Console
1. Open browser: http://localhost:5000
2. Press **F12** or **Ctrl+Shift+I**
3. Go to **Console** tab
4. See server status, API calls, and errors

### Clear Shopping Cart
Open browser **Developer Tools** → **Console** and run:
```javascript
localStorage.removeItem("cart");
location.reload();
```

---

## 🔒 Security Features

✅ **XSS Protection** - All user input is escaped
✅ **Input Validation** - Type checking on both client & server
✅ **CORS Enabled** - Safe cross-origin requests
✅ **Error Messages** - Don't expose sensitive info
✅ **Unique IDs** - Prevents data manipulation

---

## 📊 Database Info

### Mock Database (Default)
- **Location**: In-memory (RAM)
- **Persistence**: Resets when server restarts
- **Perfect for**: Testing, development
- **No setup needed**: Just run the server!

### MongoDB (Optional)
- **Data persists**: Survives server restarts
- **Cloud ready**: Use MongoDB Atlas
- **Production-ready**: Full querying capabilities

---

## 🚀 Deployment

To deploy to production, see [DEPLOYMENT.md](./DEPLOYMENT.md) (coming soon)

---

## 📝 Notes

- Cart data is stored in browser **localStorage** (client-side)
- Products are stored in database (server-side)
- Clearing browser cookies will NOT clear cart
- Use **Incognito mode** to test cart isolation

---

## 📞 Support

For issues or questions:
1. Check the **Troubleshooting** section above
2. Check **Developer Console** (F12) for errors
3. Verify server is running: http://localhost:5000/health
4. Check **package.json** has all dependencies installed

---

## 📜 License

ISC License - Free to use and modify

---

**Happy Shopping! 🎉**
