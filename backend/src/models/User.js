const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true, collection: 'users' });

module.exports = model('User', userSchema);
