/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const ahora = new Date();
    await queryInterface.bulkInsert('tipos_mejora', [
      {
        tipo: 'espada_acero', atributo: 'ataque', bono: 1, precio: 3, createdAt: ahora, updatedAt: ahora,
      },
      {
        tipo: 'escudo_hierro', atributo: 'defensa', bono: 1, precio: 3, createdAt: ahora, updatedAt: ahora,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tipos_mejora', null, {});
  },
};
