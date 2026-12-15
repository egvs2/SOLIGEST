const { Router } = require('express');
const doacaoController = require('../controllers/doacaoController');

const router = Router();

router.post('/', doacaoController.registrar);
router.get('/', doacaoController.listar);
router.get('/:id', doacaoController.buscarPorId);
router.get('/:id/comprovante', doacaoController.emitirComprovante);
router.patch('/:id/status', doacaoController.estornar);

module.exports = router;