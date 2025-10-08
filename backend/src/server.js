const http = require('http');
const app = require('./app');
const config = require('./config');
const { sequelize } = require('./database/models');

const server = http.createServer(app);

async function start() {
  const port = config.port || 4000;
  try {
    await sequelize.authenticate();
    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
