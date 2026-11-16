'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TipoMejora extends Model {
    static associate(models) {
      this.hasMany(models.Mejora, { foreignKey: 'tipo', as: 'mejoras' }); //todas las mejoras de este tipo
    }
  }
  TipoMejora.init({
    tipo: {
      type: DataTypes.STRING,
      allowNull: false,
      primaryKey: true
    },
    atributo: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: { args: [['ataque', 'defensa']], msg: 'El atributo debe ser "ataque" o "defensa"' }
      }
    },
    bono: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'El bono no puede ser negativo' }
      }
    },
    precio: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'El precio no puede ser negativo' }
      }
    }
  }, {
    sequelize,
    modelName: 'TipoMejora',
    tableName: 'tipos_mejora'
  });
  return TipoMejora;
};