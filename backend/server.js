const path = require('node:path');
const { once } = require('node:events');
const dotenv = require('dotenv');
const { createApp } = require('./src/app');
const { readConfig } = require('./src/config/env');
const User = require('./src/models/User');
const UserProfile = require('./src/models/UserProfile');
const Exercise = require('./src/models/Exercise');
const WorkoutPlan = require('./src/models/WorkoutPlan');
const WorkoutLog = require('./src/models/WorkoutLog');
const DisciplineRules = require('./src/models/DisciplineRules');
const { connectDatabase, disconnectDatabase } = require('./src/config/database');

dotenv.config({ path: path.join(__dirname, '.env'), quiet: true });

async function start() {
  const { mongoUri, host, port, jwtSecret } = readConfig(process.env);
  await connectDatabase(mongoUri);
  await Promise.all([User.init(), UserProfile.init(), Exercise.init(), WorkoutPlan.init(), DisciplineRules.init(), WorkoutLog.init()]);

  const server = createApp({ jwtSecret }).listen(port, host);
  await once(server, 'listening');
  console.log(`StrictFit API đang lắng nghe tại http://${host}:${port}/api/health`);

  function stop() {
    server.close(async (error) => {
      if (error) process.exitCode = 1;
      try {
        await disconnectDatabase();
      } catch {
        console.error('Không đóng được kết nối MongoDB.');
        process.exitCode = 1;
      }
    });
  }

  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

start().catch(async (error) => {
  console.error(`Không khởi động được StrictFit API. ${error.message}`);
  process.exitCode = 1;
  await disconnectDatabase().catch(() => {});
});
