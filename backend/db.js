const { Sequelize } = require('sequelize');

const sequelize = new Sequelize("events_db", "root", "", {
  host: "localhost",
  port: 3307,
  dialect: "mysql",
  logging: false,
});

module.exports = sequelize;

sequelize.authenticate()
  .then(() => console.log("✅ Database connected..."))
  .catch(err => console.log("❌ Error: " + err));
