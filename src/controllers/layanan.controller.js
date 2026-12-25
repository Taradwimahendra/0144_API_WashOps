const { Op } = require('sequelize');
const { Layanan, Pesanan } = require('../models');

exports.getAllLayanan = async (req, res) => {
  try {
    const { search } = req.query;
    const whereClause = search
      ? { nama_layanan: { [Op.iLike]: `%${search}%` } }
      : {};

    const data = await Layanan.findAll({
      where: whereClause,
      order: [['nama_layanan', 'ASC']]
    });
    res.json({ success: true, message: 'Daftar layanan berhasil dimuat', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLayananById = async (req, res) => {
  try {
    const data = await Layanan.findByPk(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan' });
    }
    res.json({ success: true, message: 'Detail layanan', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createLayanan = async (req, res) => {
  try {
    const { nama_layanan, harga_per_satuan, satuan } = req.body;
    if (!nama_layanan || harga_per_satuan == null || Number(harga_per_satuan) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Nama layanan wajib diisi dan harga tidak boleh negatif'
      });
    }

    const data = await Layanan.create({
      nama_layanan,
      harga_per_satuan,
      satuan: satuan || 'kilogram'
    });
    res.status(201).json({ success: true, message: 'Layanan berhasil ditambahkan', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateLayanan = async (req, res) => {
  try {
    const layanan = await Layanan.findByPk(req.params.id);
    if (!layanan) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan' });
    }

    const { nama_layanan, harga_per_satuan, satuan } = req.body;
    if (!nama_layanan || harga_per_satuan == null || Number(harga_per_satuan) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Nama layanan wajib diisi dan harga tidak boleh negatif'
      });
    }

    await layanan.update({ nama_layanan, harga_per_satuan, satuan });
    res.json({ success: true, message: 'Layanan berhasil diperbarui', data: layanan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteLayanan = async (req, res) => {
  try {
    const layanan = await Layanan.findByPk(req.params.id);
    if (!layanan) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan' });
    }

    const jumlahPesanan = await Pesanan.count({ where: { id_layanan: req.params.id } });
    if (jumlahPesanan > 0) {
      return res.status(400).json({
        success: false,
        message: 'Layanan tidak dapat dihapus karena sudah dipakai pada transaksi pesanan'
      });
    }

    await layanan.destroy();
    res.json({ success: true, message: 'Layanan berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};