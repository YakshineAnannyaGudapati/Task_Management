const { Sequelize } = require('sequelize');
const dbConfig = require('../../config/database.config');

const env = process.env.NODE_ENV || 'development';
const config = dbConfig[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  {
    host: config.host,
    port: config.port,
    dialect: config.dialect,
    logging: config.logging,
  }
);

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Models
const Role = require('./role')(sequelize, Sequelize.DataTypes);
const User = require('./user')(sequelize, Sequelize.DataTypes);
const UserRole = require('./userRole')(sequelize, Sequelize.DataTypes);
const Project = require('./project')(sequelize, Sequelize.DataTypes);
const ProjectUser = require('./projectUser')(sequelize, Sequelize.DataTypes);
const Sprint = require('./sprint')(sequelize, Sequelize.DataTypes);
const Task = require('./task')(sequelize, Sequelize.DataTypes);

// Associations
User.belongsToMany(Role, { through: UserRole, foreignKey: 'user_id', otherKey: 'role_id' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'role_id', otherKey: 'user_id' });

UserRole.belongsTo(User, { foreignKey: 'user_id' });
UserRole.belongsTo(Role, { foreignKey: 'role_id' });
User.hasMany(UserRole, { foreignKey: 'user_id' });
Role.hasMany(UserRole, { foreignKey: 'role_id' });

// Project associations
Project.belongsTo(User, { as: 'creator', foreignKey: 'created_by' });
Project.belongsTo(User, { as: 'updater', foreignKey: 'updated_by' });
Project.belongsToMany(User, { through: ProjectUser, foreignKey: 'project_id', otherKey: 'user_id', as: 'members' });
User.belongsToMany(Project, { through: ProjectUser, foreignKey: 'user_id', otherKey: 'project_id', as: 'projects' });
ProjectUser.belongsTo(Project, { foreignKey: 'project_id' });
ProjectUser.belongsTo(User, { foreignKey: 'user_id' });
Project.hasMany(ProjectUser, { foreignKey: 'project_id' });
User.hasMany(ProjectUser, { foreignKey: 'user_id' });

// Sprint associations
Sprint.belongsTo(Project, { foreignKey: 'project_id' });
Sprint.belongsTo(User, { as: 'creator', foreignKey: 'created_by' });
Sprint.belongsTo(User, { as: 'updater', foreignKey: 'updated_by' });
Project.hasMany(Sprint, { foreignKey: 'project_id' });

// Task associations
Task.belongsTo(Project, { foreignKey: 'project_id' });
Task.belongsTo(Sprint, { foreignKey: 'sprint_id' });
Task.belongsTo(User, { as: 'assignee', foreignKey: 'assignee_id' });
Task.belongsTo(User, { as: 'creator', foreignKey: 'created_by' });
Task.belongsTo(User, { as: 'updater', foreignKey: 'updated_by' });
Project.hasMany(Task, { foreignKey: 'project_id' });
Sprint.hasMany(Task, { foreignKey: 'sprint_id' });

// Export models
db.Role = Role;
db.User = User;
db.UserRole = UserRole;
db.Project = Project;
db.ProjectUser = ProjectUser;
db.Sprint = Sprint;
db.Task = Task;

module.exports = db;
