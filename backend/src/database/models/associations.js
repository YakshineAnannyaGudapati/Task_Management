// ProjectUser.js
ProjectUser.belongsTo(User, { foreignKey: 'user_id' });
ProjectUser.belongsTo(Project, { foreignKey: 'project_id' });

// Project.js
Project.belongsToMany(User, { through: ProjectUser, foreignKey: 'project_id', as: 'teamMembers' });

// User.js
User.belongsToMany(Project, { through: ProjectUser, foreignKey: 'user_id', as: 'projects' });
User.belongsToMany(Role, { through: 'UserRoles', foreignKey: 'user_id' });
