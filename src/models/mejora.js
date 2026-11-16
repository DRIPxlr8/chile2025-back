'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Mejora extends Model {
    static associate(models) {
      this.belongsTo(models.Partida, { foreignKey: 'partida_id', as: 'partida' }); //existe dentro de una partida
      this.belongsTo(models.Usuario, { foreignKey: 'jugador_id', as: 'jugador' }); //pertenece a un jugador, aún estando equipada
      this.belongsTo(models.TipoMejora, { foreignKey: 'tipo', as: 'tipo_mejora' }); //bono y precio salen del catálogo
      this.belongsTo(models.Unidad, { foreignKey: 'unidad_id', as: 'unidad' }); //la unidad a la que está equipada, si no es nulo porque está en el inventario
    }
  }
  Mejora.init({
    mejora_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    partida_id: { 
      type: DataTypes.INTEGER,
      allowNull: false
    },
    jugador_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    tipo: {
      type: DataTypes.STRING,
      allowNull: false
    },
    unidad_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Mejora',
    tableName: 'mejoras'
  });
  return Mejora;
};