const { Router } = require('express');
const { ApiError } = require('../middleware/errors');

function createHealthRouter(checkDatabase) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!(await checkDatabase())) {
      throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'API phản hồi, MongoDB đang mất kết nối.');
    }

    res.json({
      success: true,
      data: { service: 'strictfit-api', status: 'ok', database: 'connected' },
    });
  });

  return router;
}

module.exports = { createHealthRouter };
