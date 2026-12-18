const express = require('express');
const { isDatabaseReady } = require('./config/database');
const { ApiError, errorHandler } = require('./middleware/errors');
const { createHealthRouter } = require('./routes/health');

const { createRequireAuth } = require('./middleware/auth');
const { createAuthRouter } = require('./routes/auth');
const { createProfileRouter } = require('./routes/profile');
const { createExerciseRouter } = require('./routes/exercises');
const { createPlanRouter } = require('./routes/plans');
const { createDisciplineRuleRouter } = require('./routes/disciplineRules');
const { createWorkoutRouter } = require('./routes/workouts');
const { createProgressRouter } = require('./routes/progress');

function createApp({ jwtSecret, checkDatabase = isDatabaseReady, workoutClock }) {
  const requireAuth = createRequireAuth(jwtSecret);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/health', createHealthRouter(checkDatabase));
  app.use('/api/auth', createAuthRouter(jwtSecret, requireAuth));
  app.use('/api/profile', createProfileRouter(requireAuth));
  app.use('/api/exercises', createExerciseRouter());
  app.use('/api/plans', createPlanRouter(jwtSecret, requireAuth));
  app.use('/api/rules', createDisciplineRuleRouter(requireAuth));
  app.use('/api/workouts', createWorkoutRouter(jwtSecret, requireAuth, workoutClock));
  app.use('/api/progress', createProgressRouter(requireAuth, workoutClock));
  app.use(() => {
    throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn API.');
  });
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
