const express = require('express');
const router = express.Router();
const pembayaranController = require('../controllers/pembayaran.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/', pembayaranController.getAllPembayaran);
router.put('/:id/lunas', pembayaranController.tandaiLunas);

module.exports = router;