const express = require('express');
const router = express.Router();
const pelangganController = require('../controllers/pelanggan.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/', pelangganController.getAllPelanggan);
router.get('/:id', pelangganController.getPelangganById);
router.post('/', pelangganController.createPelanggan);
router.put('/:id', pelangganController.updatePelanggan);
router.delete('/:id', pelangganController.deletePelanggan);

module.exports = router;