const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Layanan = sequelize.define('Layanan', {
  id_layanan: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nama_layanan: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  harga_per_satuan: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  satuan: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'kilogram'
  }
}, {
  tableName: 'layanan',
  timestamps: false
});

module.exports = Layanan;