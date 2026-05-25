/**
 * src/routes/packages.js
 */
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/packageController');

router.get('/',      ctrl.getPackages);
router.get('/:id',   ctrl.getPackageById);
router.post('/',     ctrl.createPackage);
router.put('/:id',   ctrl.updatePackage);
router.delete('/:id',ctrl.deletePackage);

module.exports = router;
