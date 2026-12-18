const path = require('node:path');
const dotenv = require('dotenv');
const { readConfig } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const Exercise = require('../models/Exercise');
const upperBody = require('./data/upperBody');
const lowerBody = require('./data/lowerBody');
const coreCardio = require('./data/coreCardio');

const exerciseCatalog = [...upperBody, ...lowerBody, ...coreCardio];

async function seedExerciseLibrary() {
  if (new Set(exerciseCatalog.map(({ slug }) => slug)).size !== exerciseCatalog.length) {
    throw new Error('Dữ liệu seed có mã bài tập trùng.');
  }

  const exercises = exerciseCatalog.map((entry) => new Exercise(entry));
  // Kiểm tra cả danh sách trước khi ghi để tránh lỗi dữ liệu giữa đợt seed.
  await Promise.all(exercises.map((exercise) => exercise.validate()));
  await Exercise.init();

  const operations = exercises.map((exercise) => {
    const { _id, slug, ...data } = exercise.toObject({ versionKey: false });
    return { updateOne: { filter: { slug }, update: { $set: data }, upsert: true } };
  });
  const result = await Exercise.bulkWrite(operations);
  return { total: exercises.length, inserted: result.upsertedCount, matched: result.matchedCount };
}

async function main() {
  dotenv.config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });
  try {
    const { mongoUri } = readConfig(process.env);
    await connectDatabase(mongoUri);
    const { total, inserted, matched } = await seedExerciseLibrary();
    console.log(`Thư viện có ${total} bài mẫu. Thêm ${inserted} bài, khớp ${matched} bài theo mã.`);
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`Không seed được thư viện. ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { exerciseCatalog, seedExerciseLibrary };
