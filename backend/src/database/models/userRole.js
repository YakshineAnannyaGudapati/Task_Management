const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserRole = sequelize.define('UserRole', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    role_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    deleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    deleted_by: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  }, {
    tableName: 'user_roles',
    timestamps: false,
    underscored: true,
    indexes: [
      {
        name: 'uq_user_role',
        unique: true,
        fields: ['user_id', 'role_id'],
      }
    ]
  });

  return UserRole;
};
