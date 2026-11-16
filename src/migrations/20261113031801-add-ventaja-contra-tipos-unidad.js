
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.transaction(async (transaction) => {

            // Revisar las columnas actuales de la tabla
            const columnas = await queryInterface.describeTable(
                'tipos_unidad',
                { transaction }
            );

            // Agregar la columna solamente si no existe
            if (!columnas.ventaja_contra) {
                await queryInterface.addColumn(
                    'tipos_unidad',
                    'ventaja_contra',
                    {
                        type: Sequelize.STRING,
                        allowNull: true
                    },
                    { transaction }
                );
            }

            // Asignar las ventajas de cada tipo de unidad
            await queryInterface.bulkUpdate(
                'tipos_unidad',
                { ventaja_contra: 'arquero' },
                { tipo: 'caballero' },
                { transaction }
            );

            await queryInterface.bulkUpdate(
                'tipos_unidad',
                { ventaja_contra: 'mago' },
                { tipo: 'arquero' },
                { transaction }
            );

            await queryInterface.bulkUpdate(
                'tipos_unidad',
                { ventaja_contra: 'caballero' },
                { tipo: 'mago' },
                { transaction }
            );

            // Verificar que no queden tipos sin ventaja
            const [sinVentaja] = await queryInterface.sequelize.query(
                'SELECT tipo FROM tipos_unidad WHERE ventaja_contra IS NULL',
                { transaction }
            );

            if (sinVentaja.length > 0) {
                throw new Error('Existen tipos de unidad sin ventaja asignada');
            }

            // Exigir una ventaja para cada tipo
            await queryInterface.changeColumn(
                'tipos_unidad',
                'ventaja_contra',
                {
                    type: Sequelize.STRING,
                    allowNull: false
                },
                { transaction }
            );
        });
    },

    async down(queryInterface, Sequelize) {
        // No se elimina la columna porque la migración
        // original del proyecto también la requiere.
    }
};
