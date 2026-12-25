const { Op } = require('sequelize');
const { sequelize, Pesanan, Pelanggan, Layanan, Pembayaran, User } = require('../models');

const generateNomorNota = () => {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `WO-${datePart}-${randomPart}`;
};

/**
 * Mengambil harga asli tiap add-on dari tabel Layanan lalu menghitung subtotalnya.
 * Format input `addons` dari frontend/Android:
 * [{ id_layanan: "...", qty: 1 }, ...]
 * atau { nama: "Detergen Cair", qty: 1, harga_satuan: 2000 }
 */
const buildAddonsAndTotal = async (rawAddons, transaction) => {
  if (!Array.isArray(rawAddons) || rawAddons.length === 0) {
    return { cleanAddons: [], totalAddon: 0 };
  }

  const cleanAddons = [];
  let totalAddon = 0;

  for (const item of rawAddons) {
    const qty = Number(item?.qty || 0);
    if (qty <= 0) continue;

    let nama = item?.nama ? String(item.nama).trim() : '';
    let hargaSatuan = Number(item?.harga_satuan || 0);
    const idLayanan = item?.id_layanan || null;

    // Prioritaskan data terbaru dari tabel Layanan jika id_layanan dikirim
    if (idLayanan) {
      const addonLayanan = await Layanan.findByPk(idLayanan, { transaction });
      if (addonLayanan) {
        nama = addonLayanan.nama_layanan;
        hargaSatuan = Number(addonLayanan.harga_per_satuan);
      }
    }

    if (!nama) continue;

    const subtotal = hargaSatuan * qty;
    totalAddon += subtotal;

    cleanAddons.push({
      id_layanan: idLayanan,
      nama,
      qty,
      harga_satuan: hargaSatuan,
      subtotal
    });
  }

  return { cleanAddons, totalAddon };
};

exports.getAllPesanan = async (req, res) => {
  try {
    const { search, status } = req.query;
    const whereClause = {};

    if (search) {
      whereClause.nomor_nota = { [Op.iLike]: `%${search}%` };
    }
    if (status) {
      whereClause.status_pesanan = status;
    }

    const data = await Pesanan.findAll({
      where: whereClause,
      include: [
        { model: Pelanggan, as: 'pelanggan' },
        { model: Layanan, as: 'layanan' },
        { model: Pembayaran, as: 'pembayaran' },
        { model: User, as: 'kasir', attributes: ['id', 'nama', 'email'] }
      ],
      order: [['tanggal_masuk', 'DESC']]
    });

    res.json({ success: true, message: 'Daftar pesanan berhasil dimuat', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPesananById = async (req, res) => {
  try {
    const data = await Pesanan.findByPk(req.params.id, {
      include: [
        { model: Pelanggan, as: 'pelanggan' },
        { model: Layanan, as: 'layanan' },
        { model: Pembayaran, as: 'pembayaran' },
        { model: User, as: 'kasir', attributes: ['id', 'nama', 'email'] }
      ]
    });
    if (!data) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    res.json({ success: true, message: 'Detail pesanan', data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPesanan = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      id_pelanggan,
      id_layanan,
      berat_cucian,
      gunakan_antar,
      biaya_antar: inputBiayaAntar,
      addons
    } = req.body;

    if (!id_pelanggan || !id_layanan || !berat_cucian || Number(berat_cucian) <= 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: 'Pelanggan, layanan, dan berat cucian (> 0) wajib diisi'
      });
    }

    const layanan = await Layanan.findByPk(id_layanan, { transaction: t });
    if (!layanan) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Paket layanan tidak ditemukan' });
    }

    const isAntar = Boolean(gunakan_antar);
    const biaya_antar = isAntar
      ? (inputBiayaAntar != null ? Math.max(0, Number(inputBiayaAntar)) : 5000)
      : 0;

    // Hitung add-on (Detergen Cair, Softener, Parfum Lavender, dll.) dari harga terbaru di DB
    const { cleanAddons, totalAddon } = await buildAddonsAndTotal(addons, t);

    const total_tagihan =
      (Number(layanan.harga_per_satuan) * Number(berat_cucian)) + totalAddon + biaya_antar;
    const nomor_nota = generateNomorNota();

    const pesananBaru = await Pesanan.create({
      nomor_nota,
      id_pelanggan,
      id_layanan,
      id_kasir: req.user.id,
      berat_cucian: Number(berat_cucian),
      total_tagihan,
      gunakan_antar: isAntar,
      status_pesanan: 'antre',
      addons: cleanAddons
    }, { transaction: t });

    await Pembayaran.create({
      id_pesanan: pesananBaru.id_pesanan,
      total_tagihan,
      status_bayar: 'belum_lunas',
      waktu_bayar: null
    }, { transaction: t });

    await t.commit();

    const hasilLengkap = await Pesanan.findByPk(pesananBaru.id_pesanan, {
      include: [
        { model: Pelanggan, as: 'pelanggan' },
        { model: Layanan, as: 'layanan' },
        { model: Pembayaran, as: 'pembayaran' }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat',
      data: hasilLengkap
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePesanan = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const pesanan = await Pesanan.findByPk(req.params.id, { transaction: t });
    if (!pesanan) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }

    const {
      id_pelanggan,
      id_layanan,
      berat_cucian,
      gunakan_antar,
      biaya_antar: inputBiayaAntar,
      status_pesanan,
      addons
    } = req.body;

    const targetPelanggan = id_pelanggan || pesanan.id_pelanggan;
    const targetLayanan = id_layanan || pesanan.id_layanan;
    const targetBerat = berat_cucian != null ? Number(berat_cucian) : Number(pesanan.berat_cucian);
    const targetAntar = gunakan_antar != null ? Boolean(gunakan_antar) : pesanan.gunakan_antar;

    if (!targetBerat || targetBerat <= 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: 'Berat cucian harus lebih dari 0'
      });
    }

    const layanan = await Layanan.findByPk(targetLayanan, { transaction: t });
    if (!layanan) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Paket layanan tidak ditemukan' });
    }

    // Jika addons dikirim, hitung ulang dari DB; jika tidak, pertahankan addons yang lama
    let targetAddons = pesanan.addons || [];
    let totalAddon = 0;

    if (addons !== undefined) {
      const built = await buildAddonsAndTotal(addons, t);
      targetAddons = built.cleanAddons;
      totalAddon = built.totalAddon;
    } else if (Array.isArray(targetAddons)) {
      totalAddon = targetAddons.reduce(
        (sum, item) => sum + Number(item.subtotal || (item.qty * item.harga_satuan) || 0),
        0
      );
    }

    const biaya_antar = targetAntar
      ? (inputBiayaAntar != null ? Math.max(0, Number(inputBiayaAntar)) : 5000)
      : 0;
    const total_tagihan = (Number(layanan.harga_per_satuan) * targetBerat) + totalAddon + biaya_antar;

    let targetStatus = status_pesanan || pesanan.status_pesanan;
    const validStatus = ['antre', 'diproses', 'selesai', 'sedang_diantar'];
    if (!validStatus.includes(targetStatus)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Status pesanan tidak valid' });
    }
    if (targetStatus === 'sedang_diantar' && !targetAntar) {
      targetStatus = 'selesai';
    }

    await pesanan.update({
      id_pelanggan: targetPelanggan,
      id_layanan: targetLayanan,
      berat_cucian: targetBerat,
      total_tagihan,
      gunakan_antar: targetAntar,
      status_pesanan: targetStatus,
      addons: targetAddons
    }, { transaction: t });

    // Sinkronkan total_tagihan di tabel pembayaran
    await Pembayaran.update(
      { total_tagihan },
      { where: { id_pesanan: pesanan.id_pesanan }, transaction: t }
    );

    await t.commit();

    const hasilLengkap = await Pesanan.findByPk(pesanan.id_pesanan, {
      include: [
        { model: Pelanggan, as: 'pelanggan' },
        { model: Layanan, as: 'layanan' },
        { model: Pembayaran, as: 'pembayaran' }
      ]
    });

    res.json({
      success: true,
      message: 'Pesanan berhasil diperbarui',
      data: hasilLengkap
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateStatusPesanan = async (req, res) => {
  try {
    const pesanan = await Pesanan.findByPk(req.params.id);
    if (!pesanan) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });

    const { status_pesanan } = req.body;
    const validStatus = ['antre', 'diproses', 'selesai', 'sedang_diantar'];

    if (!validStatus.includes(status_pesanan)) {
      return res.status(400).json({ success: false, message: 'Status pesanan tidak valid' });
    }

    if (status_pesanan === 'sedang_diantar' && !pesanan.gunakan_antar) {
      return res.status(400).json({
        success: false,
        message: 'Status sedang_diantar hanya berlaku untuk pesanan yang menggunakan layanan antar'
      });
    }

    await pesanan.update({ status_pesanan });
    res.json({ success: true, message: 'Status pesanan berhasil diperbarui', data: pesanan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePesanan = async (req, res) => {
  try {
    const pesanan = await Pesanan.findByPk(req.params.id);
    if (!pesanan) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });

    await pesanan.destroy();
    res.json({ success: true, message: 'Pesanan beserta catatan pembayarannya berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};