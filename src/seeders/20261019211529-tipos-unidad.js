/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const ahora = new Date();
    await queryInterface.bulkInsert('tipos_unidad', [
      {
        tipo: 'caballero', ataque_base: 3, defensa_base: 3, ventaja_contra: 'arquero', createdAt: ahora, updatedAt: ahora,
      },
      {
        tipo: 'arquero', ataque_base: 3, defensa_base: 2, ventaja_contra: 'mago', createdAt: ahora, updatedAt: ahora,
      },
      {
        tipo: 'mago', ataque_base: 2, defensa_base: 2, ventaja_contra: 'caballero', createdAt: ahora, updatedAt: ahora,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tipos_unidad', null, {});
  },
};
