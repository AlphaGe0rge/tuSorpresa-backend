const express = require('express');

const SurpriseController = require('../controllers/surprise.controller');
const authMiddleware = require('../middleware/auth.middleware');
const optionalAuthMiddleware = require('../middleware/optional-auth.middleware');
const editTokenMiddleware = require('../middleware/edit-token.middleware');

const uploadPhotos = require('../middleware/upload-photos');
const router = express.Router();

router.post('/', optionalAuthMiddleware, SurpriseController.create);
router.get('/mine', authMiddleware, SurpriseController.getMine);
router.get('/my/:id', authMiddleware, SurpriseController.getMyById);
router.put('/my/:id', authMiddleware, SurpriseController.updateMyById);
router.get('/creation/recover', editTokenMiddleware, SurpriseController.getByEditToken);
router.put('/creation/recover', editTokenMiddleware, SurpriseController.updateByEditToken);
router.post('/creation/photos/replace', editTokenMiddleware, uploadPhotos.array('photos', 3), SurpriseController.replacePhotosByEditToken);
router.post('/creation/photos', editTokenMiddleware, uploadPhotos.array('photos', 3), SurpriseController.uploadSurprisePhotos);
router.post('/my/:id/photos', authMiddleware, uploadPhotos.array('photos', 3), SurpriseController.uploadMySurprisePhotos);
router.post('/my/:id/photos/replace',authMiddleware, uploadPhotos.array('photos', 3), SurpriseController.replaceMySurprisePhotos);
router.delete('/my/:id/photos', authMiddleware, SurpriseController.deleteMySurprisePhoto);
router.get('/:publicToken', SurpriseController.getPublic);

module.exports = router;