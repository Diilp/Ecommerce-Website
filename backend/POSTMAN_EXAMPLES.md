# Postman Examples

## 1. Admin Login

`POST http://localhost:5000/api/users/login`

```json
{
  "email": "admin.test@electroshop.local",
  "password": "Admin123!",
  "role": "admin"
}
```

## 2. Add Product

`POST http://localhost:5000/api/admin/products`

Headers:

`Authorization: Bearer <ADMIN_TOKEN>`

```json
{
  "name": "Nova Gaming Monitor",
  "price": 42000,
  "description": "A fast 27 inch gaming display.",
  "category": "Monitors",
  "image": "https://example.com/monitor.jpg",
  "features": ["27 inch IPS", "165Hz refresh rate", "1ms response"],
  "stock": 14
}
```

## 3. Update Product

`PUT http://localhost:5000/api/admin/products/:id`

Headers:

`Authorization: Bearer <ADMIN_TOKEN>`

```json
{
  "price": 39999,
  "stock": 18,
  "features": ["27 inch IPS", "180Hz refresh rate", "1ms response"]
}
```

## 4. Update Stock

`PATCH http://localhost:5000/api/admin/products/:id/stock`

Headers:

`Authorization: Bearer <ADMIN_TOKEN>`

```json
{
  "stock": 25
}
```

## 5. Place Order

`POST http://localhost:5000/api/orders`

Headers:

`Authorization: Bearer <USER_TOKEN>`

```json
{
  "items": [
    {
      "productId": "PRODUCT_ID_HERE",
      "quantity": 1
    }
  ],
  "paymentMethod": "cash_on_delivery",
  "shippingAddress": {
    "fullName": "Buyer Name",
    "addressLine1": "Kathmandu Street",
    "city": "Kathmandu",
    "country": "Nepal",
    "postalCode": "44600"
  }
}
```

## 6. Get My Orders

`GET http://localhost:5000/api/orders/my`

Headers:

`Authorization: Bearer <USER_TOKEN>`

## 7. Get All Orders

`GET http://localhost:5000/api/admin/orders`

Headers:

`Authorization: Bearer <ADMIN_TOKEN>`

## 8. Update Order Status and Message

`PUT http://localhost:5000/api/admin/orders/:id`

Headers:

`Authorization: Bearer <ADMIN_TOKEN>`

```json
{
  "status": "processing",
  "adminMessage": "Your order is being processed."
}
```
