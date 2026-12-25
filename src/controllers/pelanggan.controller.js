const { Op } = require('sequelize');
const { Pelanggan, Pesanan } = require('../models');

exports.getAllPelanggan = async (req, res) => {
  try {
    const { search } = req.query;
    const whereClause = search
      ? {
          [Op.or]: [
            { nama_pelanggan: { [Op.iLike]: `%${search}%` } },
            { nomor_whatsapp: { [Op.iLike]: `%${search}%` } }
          ]
        }
      : {};

    const data = await Pelanggan.findAll({
      where: whereClause,
      order: [['nama_pelanggan', 'ASC']]
    });
    res.json({ success: true, message: 'Daftar pelanggan berhasil dimuat', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPelangganById = async (req, res) => {
  try {
    const data = await Pelanggan.findByPk(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan' });
    res.json({ success: true, message: 'Detail pelanggan', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPelanggan = async (req, res) => {
  try {
    const { nama_pelanggan, nomor_whatsapp, alamat } = req.body;
    if (!nama_pelanggan || !nomor_whatsapp) {
      return res.status(400).json({ success: false, message: 'Nama dan nomor WhatsApp wajib diisi' });
    }
    const data = await Pelanggan.create({ nama_pelanggan, nomor_whatsapp, alamat });
    res.status(201).json({ success: true, message: 'Pelanggan berhasil ditambahkan', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePelanggan = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findByPk(req.params.id);
    if (!pelanggan) return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan' });

    const { nama_pelanggan, nomor_whatsapp, alamat } = req.body;
    await pelanggan.update({ nama_pelanggan, nomor_whatsapp, alamat });
    res.json({ success: true, message: 'Data pelanggan berhasil diperbarui', data: pelanggan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePelanggan = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findByPk(req.params.id);
    if (!pelanggan) return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan' });

    // Aturan RESTRICT SRS 3.3.4: Cek apakah pelanggan masih memiliki pesanan
    const jumlahPesanan = await Pesanan.count({ where: { id_pelanggan: req.params.id } });
    if (jumlahPesanan > 0) {
      return res.status(400).json({
        success: false,
        message: 'Pelanggan tidak dapat dihapus karena masih memiliki riwayat pesanan'
      });
    }

    await pelanggan.destroy();
    res.json({ success: true, message: 'Pelanggan berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};