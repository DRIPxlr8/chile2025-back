'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Usuario extends Model {
    static associate(models) {
      this.hasMany(models.Partida, { foreignKey: 'creador_id', as: 'partidas_creadas' }); //un usuario puede crear muchas partidas
      this.hasMany(models.PartidaJugador, { foreignKey: 'jugador_id', as: 'partidas_jugadas' }); //un usuario puede participar en muchas partidas
      this.belongsToMany(models.Partida, { //se obtienen todas las partidas en las que el usuario participa como jugador
        through: models.PartidaJugador, 
        foreignKey: 'jugador_id', //clave de este usuario en la tabla intermedia
        otherKey: 'partida_id', //clave de la partida a la que se une este usuario en la tabla intermedia
        as: 'partidas' 
      });
      this.hasMany(models.Unidad, {foreignKey: 'jugador_id', as: 'unidades'}); //un usuario puede tener muchas unidades
      this.hasMany(models.Mejora, {foreignKey: 'jugador_id', as: 'mejoras'}); //un usuario puede tener muchas mejoras
      this.hasMany(models.Casilla, {foreignKey: 'dueno_id', as: 'casillas_propias'}); //un usuario puede tener muchas casillas
      this.hasMany(models.CronicaEvento, { foreignKey: 'actor_id', as: 'eventos_realizados' });
    }
  }
  Usuario.init({
    usuario_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre_usuario: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'El nombre de usuario es obligatorio' },
        len: { args: [3, 50], msg: 'El nombre de usuario debe tener entre 3 y 50 caracteres' },
        is: { args: /^[a-zA-Z0-9_]+$/, msg: 'El nombre de usuario solo puede tener letras, números y guiones bajos' }
      }
    },
    correo: {
      type: DataTypes.STRING(200),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'El correo es obligatorio' },
        isEmail: { msg: 'El correo no tiene un formato válido' }
      }
    },
    contrasena: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'La contraseña es obligatoria' },
        len: { args: [6, 100], msg: 'La contraseña debe tener al menos 6 caracteres' }
      }
    },
    rol: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Jugador',
      validate: {
        isIn: { args: [['Jugador', 'Administrador']], msg: 'El rol debe ser "Jugador" o "Administrador"' }
      }
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Usuario',
    tableName: 'usuarios'
  });
  return Usuario;
};