const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pesanan = sequelize.define('Pesanan', {
  id_pesanan: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nomor_nota: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true
  },
  id_pelanggan: {
    type: DataTypes.UUID,
    allowNull: false
  },
  id_layanan: {
    type: DataTypes.UUID,
    allowNull: false
  },
  id_kasir: {
    type: DataTypes.UUID,
    allowNull: false
  },
  addons: {
  type: DataTypes.JSONB,
  allowNull: false,
  defaultValue: [],
  },

  berat_cucian: {
    type: DataTypes.DECIMAL(8, 2),
    allowNull: false
  },
  total_tagihan: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  gunakan_antar: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  status_pesanan: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'antre' // antre | diproses | selesai | sedang_diantar
  },
  tanggal_masuk: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'pesanan',
  timestamps: false
});

module.exports = Pesanan;
