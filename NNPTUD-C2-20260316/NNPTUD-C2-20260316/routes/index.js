var express = require('express');
var router = express.Router();
/* GET home page. */
//localhost:3000
router.get('/', function (req, res, next) {
  res.json({ 
    message: 'NNPTUD-C2 API Server', 
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      products: '/api/v1/products',
      reservations: '/api/v1/reservations',
      carts: '/api/v1/carts',
      inventories: '/api/v1/inventories'
    }
  });
});

module.exports = router;
