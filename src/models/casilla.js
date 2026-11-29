const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Casilla extends Model {
    static associate(models) {
      this.belongsTo(models.Partida, { foreignKey: 'partida_id', as: 'partida' }); // la casilla es parte del tablero de una partida
      this.belongsTo(models.Usuario, { foreignKey: 'dueno_id', as: 'dueno' }); // la casilla puede tener un dueño, quien controla el territorio
      this.belongsTo(models.Unidad, { foreignKey: 'unidad_id', as: 'unidad' }); // la casilla puede tener una unidad en ella
    }
  }
  Casilla.init({
    casilla_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    partida_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    x: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'x debe estar entre 0 y 7' },
        max: { args: [7], msg: 'x debe estar entre 0 y 7' },
      },
    },
    y: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'y debe estar entre 0 y 7' },
        max: { args: [7], msg: 'y debe estar entre 0 y 7' },
      },
    },
    dueno_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    es_mina_oro: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    unidad_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
    },
  }, {
    sequelize,
    modelName: 'Casilla',
    tableName: 'casillas',
  });
  return Casilla;
};
