const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pembayaran = sequelize.define('Pembayaran', {
  id_pembayaran: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  id_pesanan: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true
  },
  total_tagihan: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  status_bayar: {
    type: DataTypes.STRING(15),
    allowNull: false,
    defaultValue: 'belum_lunas' // belum_lunas | lunas
  },
  waktu_bayar: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'pembayaran',
  timestamps: false
});

module.exports = Pembayaran;