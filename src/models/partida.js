const {
  Model,
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Partida extends Model {
    static associate(models) {
      this.belongsTo(models.Usuario, { foreignKey: 'creador_id', as: 'creador' }); // una partida pertenece a un usuario que la creó
      this.belongsTo(models.Usuario, { foreignKey: 'jugador_en_turno', as: 'jugador_turno' }); // una partida tiene un jugador en turno que es un usuario
      this.belongsTo(models.Usuario, { foreignKey: 'ganador_id', as: 'ganador' }); // una partida tiene un ganador que es un usuario
      this.hasMany(models.PartidaJugador, { foreignKey: 'partida_id', as: 'participantes' }); // una partida tiene a sus participantes
      this.belongsToMany(models.Usuario, { // se obtienen todos los jugadores de la partida
        through: models.PartidaJugador,
        foreignKey: 'partida_id', // clave de esta partida en la tabla intermedia
        otherKey: 'jugador_id', // clave del jugador que participa en la partida en la tabla intermedia
        as: 'jugadores',
      });
      this.hasMany(models.Casilla, { foreignKey: 'partida_id', as: 'casillas' }); // una partida puede tener muchas casillas
      this.hasMany(models.Unidad, { foreignKey: 'partida_id', as: 'unidades' }); // una partida puede tener muchas unidades
      this.hasMany(models.Mejora, { foreignKey: 'partida_id', as: 'mejoras' }); // una partida puede tener muchas mejoras
      this.hasMany(models.CronicaEvento, { foreignKey: 'partida_id', as: 'cronica_eventos' }); // una partida puede tener muchos eventos en su crónica
    }
  }
  Partida.init({
    partida_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre_partida: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'El nombre de la partida es obligatorio' },
      },
    },
    estado: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'en_espera',
      validate: {
        isIn: { args: [['en_espera', 'en_progreso', 'finalizada']], msg: 'Estado de partida inválido' },
      },
    },
    turno_actual: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: { args: [1], msg: 'El turno debe ser mayor o igual a 1' },
      },
    },
    creador_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    jugador_en_turno: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    ganador_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  }, {
    sequelize,
    modelName: 'Partida',
    tableName: 'partidas',
  });
  return Partida;
};
