'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class PartidaJugador extends Model {
    static associate(models) {
      this.belongsTo(models.Partida, { foreignKey: 'partida_id', as: 'partida' }); //el participante pertenece a una partida
      this.belongsTo(models.Usuario, { foreignKey: 'jugador_id', as: 'jugador' }); //el participante es un usuario
    }
  }
  PartidaJugador.init({
    id: {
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
    orden_turno: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isIn: { args: [[1, 2]], msg: 'El orden de turno debe ser 1 o 2' }
      }
    },
    oro: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'El oro no puede ser negativo' }
      }
    }
  }, {
    sequelize,
    modelName: 'PartidaJugador',
    tableName: 'partida_jugadores'
  });
  return PartidaJugador;
};