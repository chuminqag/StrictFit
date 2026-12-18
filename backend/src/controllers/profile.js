const { getProfile, upsertProfile } = require('../services/profiles');
const { validateProfile } = require('../validators/profile');

async function get(req, res) {
  res.json({ success: true, data: await getProfile(req.authUser._id) });
}

async function update(req, res) {
  const profile = await upsertProfile(req.authUser._id, validateProfile(req.body));
  res.json({ success: true, data: profile });
}

module.exports = { get, update };
