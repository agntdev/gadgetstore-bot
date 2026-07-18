export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock_status: "in_stock" | "out_of_stock" | "limited";
  image_url?: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export const categories: Category[] = [
  { id: "phones", name: "Phones", description: "Smartphones and accessories" },
  { id: "laptops", name: "Laptops", description: "Notebooks and ultrabooks" },
  { id: "audio", name: "Audio", description: "Headphones, speakers, and earbuds" },
  { id: "wearables", name: "Wearables", description: "Smartwatches and fitness trackers" },
  { id: "accessories", name: "Accessories", description: "Cases, chargers, and more" },
];

export const products: Product[] = [
  {
    id: "phone-001",
    name: "Galaxy Ultra X",
    category: "phones",
    description: "6.8\" AMOLED display, 200MP camera, 5000mAh battery. Flagship performance in a sleek design.",
    price: 1199.99,
    stock_status: "in_stock",
  },
  {
    id: "phone-002",
    name: "iPhone 16 Pro",
    category: "phones",
    description: "A18 Pro chip, titanium design, 48MP camera system. The most powerful iPhone yet.",
    price: 1099.99,
    stock_status: "in_stock",
  },
  {
    id: "phone-003",
    name: "Pixel 9",
    category: "phones",
    description: "Google Tensor G4, AI-powered camera, 7 years of updates.",
    price: 799.99,
    stock_status: "limited",
  },
  {
    id: "laptop-001",
    name: "MacBook Air M3",
    category: "laptops",
    description: "13.6\" Liquid Retina, M3 chip, 18hr battery. Impossibly thin, incredibly powerful.",
    price: 1099.99,
    stock_status: "in_stock",
  },
  {
    id: "laptop-002",
    name: "ThinkPad X1 Carbon",
    category: "laptops",
    description: "14\" 2.8K OLED, Intel Ultra 7, 32GB RAM. Business-class ultrabook.",
    price: 1449.99,
    stock_status: "in_stock",
  },
  {
    id: "laptop-003",
    name: "ROG Zephyrus G14",
    category: "laptops",
    description: "14\" 165Hz, Ryzen 9, RTX 4070. Gaming power in a portable form.",
    price: 1599.99,
    stock_status: "out_of_stock",
  },
  {
    id: "audio-001",
    name: "AirPods Pro 2",
    category: "audio",
    description: "Active noise cancellation, adaptive audio, USB-C. Pure sound, zero distractions.",
    price: 249.99,
    stock_status: "in_stock",
  },
  {
    id: "audio-002",
    name: "Sony WH-1000XM5",
    category: "audio",
    description: "Industry-leading noise cancellation, 30hr battery, multipoint connection.",
    price: 349.99,
    stock_status: "in_stock",
  },
  {
    id: "audio-003",
    name: "JBL Charge 5",
    category: "audio",
    description: "Portable Bluetooth speaker with powerbank function. IP67 waterproof.",
    price: 179.99,
    stock_status: "in_stock",
  },
  {
    id: "wearable-001",
    name: "Apple Watch Ultra 2",
    category: "wearables",
    description: "49mm titanium, precision dual-frequency GPS, 36hr battery. Adventure-ready.",
    price: 799.99,
    stock_status: "in_stock",
  },
  {
    id: "wearable-002",
    name: "Galaxy Watch 6",
    category: "wearables",
    description: "Sapphire crystal, advanced sleep tracking, body composition analysis.",
    price: 329.99,
    stock_status: "in_stock",
  },
  {
    id: "wearable-003",
    name: "Fitbit Sense 2",
    category: "wearables",
    description: "Stress management, ECG, SpO2. Health insights on your wrist.",
    price: 249.99,
    stock_status: "limited",
  },
  {
    id: "acc-001",
    name: "MagSafe Charger",
    category: "accessories",
    description: "Perfectly aligned wireless charging for iPhone. Up to 15W fast charge.",
    price: 39.99,
    stock_status: "in_stock",
  },
  {
    id: "acc-002",
    name: "Anker 737 Power Bank",
    category: "accessories",
    description: "24,000mAh, 140W output. Charges a MacBook Pro at full speed.",
    price: 109.99,
    stock_status: "in_stock",
  },
  {
    id: "acc-003",
    name: "Spigen Tough Armor Case",
    category: "accessories",
    description: "Military-grade drop protection with kickstand. Fits Galaxy Ultra X.",
    price: 29.99,
    stock_status: "in_stock",
  },
];

export function getProductsByCategory(categoryId: string): Product[] {
  return products.filter((p) => p.category === categoryId);
}

export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}

export function searchProducts(query: string): Product[] {
  const q = query.toLowerCase();
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q),
  );
}
