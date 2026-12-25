const express = require('express');
const router = express.Router();
const pesananController = require('../controllers/pesanan.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/', pesananController.getAllPesanan);
router.get('/:id', pesananController.getPesananById);
router.post('/', pesananController.createPesanan);
router.put('/:id/status', pesananController.updateStatusPesanan);
router.delete('/:id', pesananController.deletePesanan);
router.put('/:id', pesananController.updatePesanan);

module.exports = router;