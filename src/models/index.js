const sequelize = require('../config/database');
const User = require('./User.model');
const Pelanggan = require('./Pelanggan.model');
const Layanan = require('./Layanan.model');
const Pesanan = require('./Pesanan.model');
const Pembayaran = require('./Pembayaran.model');

// Relasi 1:N dengan aturan RESTRICT sesuai SRS Bab 6.2
User.hasMany(Pesanan, { foreignKey: 'id_kasir', onDelete: 'RESTRICT' });
Pesanan.belongsTo(User, { foreignKey: 'id_kasir', as: 'kasir' });

Pelanggan.hasMany(Pesanan, { foreignKey: 'id_pelanggan', onDelete: 'RESTRICT' });
Pesanan.belongsTo(Pelanggan, { foreignKey: 'id_pelanggan', as: 'pelanggan' });

Layanan.hasMany(Pesanan, { foreignKey: 'id_layanan', onDelete: 'RESTRICT' });
Pesanan.belongsTo(Layanan, { foreignKey: 'id_layanan', as: 'layanan' });

// Relasi 1:1 Pesanan -> Pembayaran dengan aturan CASCADE
Pesanan.hasOne(Pembayaran, { foreignKey: 'id_pesanan', as: 'pembayaran', onDelete: 'CASCADE' });
Pembayaran.belongsTo(Pesanan, { foreignKey: 'id_pesanan', as: 'pesanan' });

module.exports = {
  sequelize,
  User,
  Pelanggan,
  Layanan,
  Pesanan,
  Pembayaran
};