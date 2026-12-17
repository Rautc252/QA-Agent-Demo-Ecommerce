const products = [
  { id: 'p-100', name: 'Everyday Backpack', description: 'A lightweight fictional day bag.', category: 'bags', priceCents: 4599 },
  { id: 'p-101', name: 'Canvas Tote', description: 'Reusable cotton tote for daily errands.', category: 'bags', priceCents: 1899 },
  { id: 'p-200', name: 'Desk Lamp', description: 'Compact LED lamp with a warm setting.', category: 'home', priceCents: 3299 },
  { id: 'p-201', name: 'Ceramic Mug', description: 'A 350 ml fictional stoneware mug.', category: 'home', priceCents: 1299 },
  { id: 'p-300', name: 'Trail Bottle', description: 'A reusable bottle for walks and hikes.', category: 'outdoors', priceCents: 2499 },
];

function listProducts(query = '') {
  const normalized = query.trim().toLocaleLowerCase();
  const items = normalized
    ? products.filter((product) => `${product.name} ${product.description} ${product.category}`.toLocaleLowerCase().includes(normalized))
    : products;
  return items.map((product) => ({ ...product }));
}

function findProduct(id) {
  const product = products.find((item) => item.id === id);
  return product ? { ...product } : null;
}

module.exports = { listProducts, findProduct };
