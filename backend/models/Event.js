const { DataTypes } = require("sequelize");
const sequelize = require("../db");
const User = require("./User");


const Event = sequelize.define("Event", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
   startAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  // date: {
  //   type: DataTypes.DATEONLY,
  //   allowNull: false,
  // },
  location: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('personal', 'professional'),
    allowNull: false,
    defaultValue: 'personal',
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    allowNull: false,
    defaultValue: 'medium',
  },
});

User.hasMany(Event, { foreignKey: "userId", onDelete: "CASCADE" });
Event.belongsTo(User, { foreignKey: "userId" });

module.exports = Event;
