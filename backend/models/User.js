const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const User = sequelize.define("User", {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false
  },
  resetToken: {
    type: DataTypes.STRING,
    allowNull: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  company: {
    type: DataTypes.STRING,
    allowNull: true
  },
  position: {
    type: DataTypes.STRING,
    allowNull: true
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true
  },
  bio: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  emailNotifications: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: true
  },
  pushNotifications: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: true
  },
  eventReminders: {
    type: DataTypes.BOOLEAN,
    allowNull: true,
    defaultValue: true
  },
  timezone: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: "Pacific Standard Time (PST)"
  }

  // age: {
  //   type: DataTypes.INTEGER
  // }
});

module.exports = User;
