const sampleProducts = [
  {
    name: "Pulse One Phone",
    price: 74999,
    description: "A premium smartphone with a cinematic display and all-day battery life.",
    category: "Phones",
    image: "",
    features: ["6.7 inch OLED display", "5,000mAh battery", "Triple camera system", "5G ready"],
    stock: 12,
    isSpotlight: true,
    isNewArrival: true
  },
  {
    name: "Panorama OLED TV",
    price: 129999,
    description: "Built for cinematic viewing with vibrant color calibration.",
    category: "Home",
    image: "",
    features: ["55 inch OLED panel", "Dolby Vision support", "Smart assistant", "Ultra slim frame"],
    stock: 5
  },
  {
    name: "Vector Pro Laptop",
    price: 99999,
    description: "A refined creator laptop with lightweight construction.",
    category: "Computing",
    image: "",
    features: ["14 inch display", "16GB RAM", "1TB SSD", "Creator-tuned cooling"],
    stock: 8
  }
];

const sampleUsers = [
  {
    name: "Demo Customer",
    email: "demo@electroshop.local",
    password: "password123",
    role: "customer"
  }
];

module.exports = {
  sampleProducts,
  sampleUsers
};
