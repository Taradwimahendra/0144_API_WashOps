const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pelanggan = sequelize.define('Pelanggan', {
  id_pelanggan: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nama_pelanggan: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  nomor_whatsapp: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  alamat: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'pelanggan',
  timestamps: false
});

module.exports = Pelanggan;