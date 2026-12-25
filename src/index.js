const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { sequelize, Layanan } = require('./models');
const authRoutes = require('./routes/auth.route');
const pelangganRoutes = require('./routes/pelanggan.route');
const layananRoutes = require('./routes/layanan.route');
const pesananRoutes = require('./routes/pesanan.route');
const pembayaranRoutes = require('./routes/pembayaran.route');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'WashOps REST API v1 is running on Supabase PostgreSQL'
  });
});

// Prefix endpoint sesuai standar proyek dosen (/api/v1/...)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/pelanggan', pelangganRoutes);
app.use('/api/v1/layanan', layananRoutes);
app.use('/api/v1/pesanan', pesananRoutes);
app.use('/api/v1/pembayaran', pembayaranRoutes);

// Sinkronisasi tabel ke Supabase PostgreSQL & Seed awal layanan jika kosong
sequelize.sync({ alter: true })
  .then(async () => {
    console.log('Berhasil terhubung & sinkronisasi dengan Supabase PostgreSQL');

    const countLayanan = await Layanan.count();
    if (countLayanan === 0) {
      await Layanan.bulkCreate([
        { nama_layanan: 'Cuci Kering Lipat', harga_per_satuan: 6000.00, satuan: 'kilogram' },
        { nama_layanan: 'Cuci Setrika Reguler', harga_per_satuan: 8000.00, satuan: 'kilogram' },
        { nama_layanan: 'Cuci Express 6 Jam', harga_per_satuan: 14000.00, satuan: 'kilogram' },
        { nama_layanan: 'Cuci Bedcover / Selimut', harga_per_satuan: 25000.00, satuan: 'potong' }
      ]);
      console.log('Data awal katalog layanan berhasil ditambahkan');
    }

    app.listen(PORT, '0.0.0.0', () => {
   console.log(`Server WashOps berjalan di http://0.0.0.0:${PORT}`);
  });
  })
  .catch((err) => {
    console.error('Gagal koneksi ke Supabase PostgreSQL:', err.message);
  });