const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');                  // ✅ add this
const errorMiddleware = require('./middleware/error.middleware');
const authRoutes = require('./modules/auth/auth.route');
const userRoutes = require('./modules/users/users.route');
const projectRoutes = require('./modules/projects/projects.route');
const sprintRoutes = require('./modules/sprints/sprints.route');
const taskRoutes = require('./modules/tasks/tasks.route');
const profileRoutes = require('./modules/profile/profile.route');
const imagesRoutes = require('./modules/images/images.route');

const app = express();

// ✅ serve static images from public/images
app.use('/images', express.static(path.join(__dirname, 'public/images')));  // ✅ add this

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false,
}));

// CORS setup
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
}));

app.use(express.json());
app.use(morgan('dev'));

const { serveImages } = require('./middleware/images.middleware');
app.use((req, res, next) => {
  console.log('Request URL:', req.url);
  next();
});
app.use(serveImages);

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/projects', projectRoutes);
app.use('/sprints', sprintRoutes);
app.use('/tasks', taskRoutes);
app.use('/profile', profileRoutes);
app.use('/images', imagesRoutes);

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'Task Project Management API' });
});

app.get('/get', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/favicon.ico', (req, res) => res.status(204).end());

app.use(errorMiddleware);

module.exports = app;
