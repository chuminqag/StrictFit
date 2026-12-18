const tails = new Map();

async function withWorkoutLock(userId, task) {
  const key = String(userId);
  const previous = tails.get(key);
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  tails.set(key, pending);
  // Lịch và nhật ký nằm ở hai collection. Thực hiện lần lượt các yêu cầu ghi của một tài khoản.
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (tails.get(key) === pending) tails.delete(key);
  }
}

module.exports = { withWorkoutLock };
