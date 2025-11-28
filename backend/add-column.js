const sequelize = require('./db');
const { DataTypes } = require('sequelize');

async function addColumns() {
  try {
    await sequelize.getQueryInterface().addColumn('Users', 'phone', {
      type: DataTypes.STRING,
      allowNull: true,
    });
    console.log('✅ phone column added successfully');

    await sequelize.getQueryInterface().addColumn('Users', 'company', {
      type: DataTypes.STRING,
      allowNull: true,
    });
    console.log('✅ company column added successfully');

    await sequelize.getQueryInterface().addColumn('Users', 'position', {
      type: DataTypes.STRING,
      allowNull: true,
    });
    console.log('✅ position column added successfully');

    await sequelize.getQueryInterface().addColumn('Users', 'location', {
      type: DataTypes.STRING,
      allowNull: true,
    });
    console.log('✅ location column added successfully');

    await sequelize.getQueryInterface().addColumn('Users', 'bio', {
      type: DataTypes.TEXT,
      allowNull: true,
    });
    console.log('✅ bio column added successfully');
  } catch (error) {
    console.log('Error adding column:', error.message);
  } finally {
    await sequelize.close();
  }
}

addColumns();
