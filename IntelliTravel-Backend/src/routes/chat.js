/**
 * src/routes/chat.js
 */
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/chatController');

router.post('/message',                ctrl.sendMessage);
router.get('/sessions',                ctrl.getSessions);
router.post('/sessions',               ctrl.createSession);
router.get('/sessions/:id/messages',   ctrl.getSessionMessages);

module.exports = router;
