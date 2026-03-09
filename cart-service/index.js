const express = require('express');
const app = express();
app.use(express.json());

let carts = {};

app.get('/cart/:userId', (req, res) => {
  res.json(carts[req.params.userId] || []);
});

app.post('/cart/:userId', (req, res) => {
  const userId = req.params.userId;
  if (!carts[userId]) carts[userId] = [];
  carts[userId].push(req.body);
  res.status(201).json(carts[userId]);
});

app.delete('/cart/:userId/:itemId', (req, res) => {
  const userId = req.params.userId;
  carts[userId] = (carts[userId] || []).filter(item => item.id != req.params.itemId);
  res.json(carts[userId]);
});

app.listen(3001, () => console.log('Cart service running on port 3001'));