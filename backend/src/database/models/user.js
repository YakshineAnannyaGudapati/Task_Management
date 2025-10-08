const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  
      status: {
        type: DataTypes.ENUM('pending', 'active', 'disabled'),
        allowNull: false,
        defaultValue: 'pending',
      },
    profile_image: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true,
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
    tableName: 'users',
    timestamps: false,
    underscored: true,
    indexes: [
      {
        name: 'idx_users_email_not_deleted',
        unique: true,
        fields: ['email'],
      },
    ],
  });

  User.associate = (models) => {
    User.belongsToMany(models.Project, { through: models.ProjectUser, foreignKey: 'user_id', as: 'projects' });
    User.hasMany(models.UserRole, { foreignKey: 'user_id' });
    User.belongsToMany(models.Role, { through: models.UserRole, foreignKey: 'user_id', as: 'roles' });
  };

  return User;
};
