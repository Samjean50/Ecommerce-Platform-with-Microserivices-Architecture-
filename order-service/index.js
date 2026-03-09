const express = require('express');
const app = express();
app.use(express.json());

let orders = [];

app.get('/orders', (req, res) => {
  res.json(orders);
});

app.post('/orders', (req, res) => {
  const order = { id: orders.length + 1, ...req.body, status: 'pending' };
  orders.push(order);
  res.status(201).json(order);
});

app.get('/orders/:id', (req, res) => {
  const order = orders.find(o => o.id == req.params.id);
  order ? res.json(order) : res.status(404).json({ error: 'Order not found' });
});

app.listen(3002, () => console.log('Order service running on port 3002'));