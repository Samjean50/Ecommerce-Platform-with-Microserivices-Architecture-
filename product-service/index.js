const express = require('express');
const app = express();
app.use(express.json());

let products = [{ id: 1, name: 'Laptop', price: 999 }];

app.get('/products', (req, res) => res.json(products));
app.post('/products', (req, res) => {
  products.push(req.body);
  res.status(201).json(req.body);
});

app.listen(3000, () => console.log('Product service on port 3000'));