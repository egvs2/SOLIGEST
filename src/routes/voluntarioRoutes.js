const { Router } = require('express');
const voluntarioController = require('../controllers/voluntarioController');

const router = Router();

router.post('/', voluntarioController.cadastrar);
router.get('/', voluntarioController.listar);
router.get('/:id', voluntarioController.buscarPorId);
router.put('/:id', voluntarioController.atualizar);
router.patch('/:id/status', voluntarioController.alterarStatus);

module.exports = router;