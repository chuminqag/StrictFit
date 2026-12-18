const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { randomBytes } = require('node:crypto');
const { join } = require('node:path');
const dotenv = require('dotenv');

const envPath = join(__dirname, '..', '.env');
const template = join(__dirname, '..', '.env.example');
const sourcePath = existsSync(envPath) ? envPath : template;
const contents = readFileSync(sourcePath, 'utf8');

if (dotenv.parse(contents).JWT_SECRET) {
  console.log('backend/.env đã có JWT_SECRET.');
} else {
  const secretLine = `JWT_SECRET=${randomBytes(32).toString('hex')}`;
  const key = /^[ \t]*(?:export[ \t]+)?JWT_SECRET[ \t]*=.*$/m;
  const updated = key.test(contents)
    ? contents.replace(key, secretLine)
    : `${contents.trimEnd()}\n${secretLine}\n`;
  writeFileSync(envPath, updated, 'utf8');
  console.log('Đã thiết lập JWT_SECRET trong backend/.env.');
}
