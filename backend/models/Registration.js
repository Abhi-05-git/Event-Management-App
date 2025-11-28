const { DataTypes } = require("sequelize");
const sequelize = require("../db");
const User = require("./User");
const Event = require("./Event");

const Registration = sequelize.define("Registration", {
}, { indexes: [{ unique: true, fields: ["userId", "eventId"] }] });

User.belongsToMany(Event, { through: Registration, foreignKey: "userId" });
Event.belongsToMany(User, { through: Registration, foreignKey: "eventId" });

module.exports = Registration;
