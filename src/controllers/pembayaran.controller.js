const { Op } = require('sequelize');
const { Pembayaran, Pesanan, Pelanggan, Layanan } = require('../models');

exports.getAllPembayaran = async (req, res) => {
  try {
    const { status_bayar, search } = req.query;
    const wherePembayaran = {};
    if (status_bayar) {
      wherePembayaran.status_bayar = status_bayar;
    }

    const wherePesanan = search
      ? { nomor_nota: { [Op.iLike]: `%${search}%` } }
      : undefined;

    const data = await Pembayaran.findAll({
      where: wherePembayaran,
      include: [
        {
          model: Pesanan,
          as: 'pesanan',
          where: wherePesanan,
          include: [
            { model: Pelanggan, as: 'pelanggan' },
            { model: Layanan, as: 'layanan' }
          ]
        }
      ],
      order: [['waktu_bayar', 'DESC']]
    });

    // FR-24: Hitung total pendapatan dari transaksi yang sudah lunas
    const totalPendapatan = data
      .filter((item) => item.status_bayar === 'lunas')
      .reduce((acc, item) => acc + Number(item.total_tagihan), 0);

    const totalBelumLunas = data
      .filter((item) => item.status_bayar === 'belum_lunas')
      .reduce((acc, item) => acc + Number(item.total_tagihan), 0);

    res.json({
      success: true,
      message: 'Rekapitulasi pembayaran berhasil dimuat',
      ringkasan: {
        total_pendapatan_lunas: totalPendapatan,
        total_tagihan_belum_lunas: totalBelumLunas,
        jumlah_transaksi: data.length
      },
      data
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.tandaiLunas = async (req, res) => {
  try {
    const id = req.params.id;
    const pembayaran = await Pembayaran.findOne({
      where: {
        [Op.or]: [
          { id_pembayaran: id },
          { id_pesanan: id }
        ]
      }
    });

    if (!pembayaran) {
      return res.status(404).json({
        success: false,
        message: 'Catatan pembayaran tidak ditemukan'
      });
    }

    if (pembayaran.status_bayar === 'lunas') {
      return res.status(400).json({
        success: false,
        message: 'Pesanan ini sudah berstatus lunas'
      });
    }

    await pembayaran.update({
      status_bayar: 'lunas',
      waktu_bayar: new Date()
    });

    res.json({
      success: true,
      message: 'Pembayaran berhasil ditandai lunas',
      data: pembayaran
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};