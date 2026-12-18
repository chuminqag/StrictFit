const mongoose = require('mongoose');

async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  } catch {
    throw new Error('Không kết nối được MongoDB. Kiểm tra MONGODB_URI và quyền truy cập.');
  }
}

async function isDatabaseReady() {
  const { connection } = mongoose;
  if (connection.readyState !== 1 || !connection.db) return false;

  // Ping kiểm tra máy chủ thực sự phản hồi, kể cả giữa hai lần driver dò trạng thái.
  try {
    return (await connection.db.command({ ping: 1 }, { timeoutMS: 2000 })).ok === 1;
  } catch {
    return false;
  }
}

function disconnectDatabase() {
  return mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase, isDatabaseReady };
