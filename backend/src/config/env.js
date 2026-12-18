function readConfig(env) {
  const mongoUri = env.MONGODB_URI?.trim();
  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//.test(mongoUri)) {
    throw new Error('Đặt MONGODB_URI hợp lệ trong backend/.env.');
  }

  const port = Number(env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT phải là số nguyên từ 1 đến 65535.');
  }

  const jwtSecret = env.JWT_SECRET?.trim();
  if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
    throw new Error('JWT_SECRET cần ít nhất 32 byte. Chạy npm run setup:env trong backend.');
  }

  return { mongoUri, port, host: env.HOST?.trim() || '0.0.0.0', jwtSecret };
}

module.exports = { readConfig };
