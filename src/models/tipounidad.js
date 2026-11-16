'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TipoUnidad extends Model {
    static associate(models) {
      this.hasMany(models.Unidad, { foreignKey: 'tipo', as: 'unidades' }); //todas las unidades de este tipo
    }
  }
  TipoUnidad.init({
    tipo: {
      type: DataTypes.STRING,
      allowNull: false,
      primaryKey: true
    },
    ataque_base: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'El ataque base no puede ser negativo' }
      }
    },
    defensa_base: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'La defensa base no puede ser negativa' }
      }
    },
    ventaja_contra: {
      type: DataTypes.STRING,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'TipoUnidad',
    tableName: 'tipos_unidad'
  });
  return TipoUnidad;
};