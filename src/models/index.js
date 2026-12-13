const fs = require('fs');
const path = require('path');
const { sequelize } = require('../config/database');

const db = {};

// Carrega automaticamente cada arquivo de modelo da pasta.
// Cada modelo deve exportar uma função (sequelize, DataTypes) => Model.
// Arquivos ainda vazios (sem função exportada) são ignorados.
fs.readdirSync(__dirname)
  .filter((arquivo) => arquivo !== 'index.js' && arquivo.endsWith('.js'))
  .forEach((arquivo) => {
    const definirModelo = require(path.join(__dirname, arquivo));
    if (typeof definirModelo !== 'function') return;

    const modelo = definirModelo(sequelize, require('sequelize').DataTypes);
    db[modelo.name] = modelo;
  });

// Associações (hasMany, belongsTo...) definidas no método estático associate de cada modelo.
Object.values(db).forEach((modelo) => {
  if (typeof modelo.associate === 'function') modelo.associate(db);
});

db.sequelize = sequelize;

module.exports = db;
