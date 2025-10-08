const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Project = sequelize.define('Project', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    status: { 
      type: DataTypes.ENUM('planned', 'in_progress', 'completed', 'on_hold'),
      allowNull: false,
      defaultValue: 'planned'
    },
    start_date: { 
      type: DataTypes.DATEONLY, 
      allowNull: true,
      validate: {
        isDate: true
      }
    },
    end_date: { 
      type: DataTypes.DATEONLY, 
      allowNull: true,
      validate: {
        isDate: true,
        isAfterStartDate(value) {
          if (this.start_date && value <= this.start_date) {
            throw new Error('End date must be after start date');
          }
        }
      }
    },
    progress: { 
      type: DataTypes.INTEGER, 
      allowNull: false, 
      defaultValue: 0,
      validate: {
        min: 0,
        max: 100
      }
    },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    due_date: { type: DataTypes.DATEONLY, allowNull: true },
    created_by: { type: DataTypes.UUID, allowNull: true },
    updated_by: { type: DataTypes.UUID, allowNull: true },
    deleted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    deleted_by: { type: DataTypes.UUID, allowNull: true },
  }, {
    tableName: 'projects',
    timestamps: false,
    underscored: true,
  });

  Project.associate = (models) => {
    Project.belongsToMany(models.User, { through: models.ProjectUser, foreignKey: 'project_id', as: 'members' });
  };

  return Project;
};
