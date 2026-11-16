'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Unidad extends Model {
    static associate(models) {
      this.belongsTo(models.Partida, { foreignKey: 'partida_id', as: 'partida' }); //la unidad existe dentro de una partida
      this.belongsTo(models.Usuario, { foreignKey: 'jugador_id', as: 'jugador' }); //pertenece a un jugador
      this.belongsTo(models.TipoUnidad, { foreignKey: 'tipo', as: 'tipo_unidad' }); //sus estadísticas base salen del catálogo
      this.hasOne(models.Casilla, { foreignKey: 'unidad_id', as: 'casilla' }); //la única casilla que ocupa
      this.hasMany(models.Mejora, { foreignKey: 'unidad_id', as: 'mejoras_equipadas' }); //mejoras equipadas en ella
    }
  }
  Unidad.init({
    unidad_id: {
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
    }
  }, {
    sequelize,
    modelName: 'Unidad',
    tableName: 'unidades'
  });
  return Unidad;
};