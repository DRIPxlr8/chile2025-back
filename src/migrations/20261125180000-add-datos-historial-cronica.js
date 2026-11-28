'use strict';

// E5-B1: ampliar la crónica sin modificar ni borrar eventos anteriores.
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.transaction(async (transaction) => {
            await queryInterface.addColumn('cronica_eventos', 'actor_id', {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: { model: 'usuarios', key: 'usuario_id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            }, { transaction });

            await queryInterface.addColumn('cronica_eventos', 'tipo_accion', {
                type: Sequelize.STRING(50),
                allowNull: true,
            }, { transaction });

            await queryInterface.addColumn('cronica_eventos', 'detalle_privado', {
                type: Sequelize.JSONB,
                allowNull: true,
            }, { transaction });
        });
    },

    async down(queryInterface) {
        await queryInterface.sequelize.transaction(async (transaction) => {
            await queryInterface.removeColumn('cronica_eventos', 'detalle_privado', { transaction });
            await queryInterface.removeColumn('cronica_eventos', 'tipo_accion', { transaction });
            await queryInterface.removeColumn('cronica_eventos', 'actor_id', { transaction });
        });
    },
};