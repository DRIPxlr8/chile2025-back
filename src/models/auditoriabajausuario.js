'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class AuditoriaBajaUsuario extends Model {}

  AuditoriaBajaUsuario.init({
    auditoria_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      autoIncrement: true,
    },
    administrador_id: { type: DataTypes.INTEGER, allowNull: false },
    usuario_eliminado_id: { type: DataTypes.INTEGER, allowNull: false },
    operacion: { type: DataTypes.STRING(50), allowNull: false },
    fecha: { type: DataTypes.DATE, allowNull: false },
  }, {
    sequelize,
    modelName: 'AuditoriaBajaUsuario',
    tableName: 'auditorias_baja_usuarios',
    timestamps: false,
  });

  return AuditoriaBajaUsuario;
};