'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class CronicaEvento extends Model {
    static associate(models) {
      this.belongsTo(models.Partida, { foreignKey: 'partida_id', as: 'partida' }); //el evento pertenece a una partida
    }
  }
  CronicaEvento.init({
    cronica_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    partida_id: { 
      type: DataTypes.INTEGER,
      allowNull: false
    },
    turno: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'El turno debe ser mayor o igual a 1' }
      }
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { args: true, msg: 'La descripción es obligatoria' }
      }
    }
  }, {
    sequelize,
    modelName: 'CronicaEvento',
    tableName: 'cronica_eventos'
  });
  return CronicaEvento;
};