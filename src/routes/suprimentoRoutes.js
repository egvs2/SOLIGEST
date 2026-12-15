const { Router } = require('express');
const suprimentoController = require('../controllers/suprimentoController');

const router = Router();

router.post('/', suprimentoController.registrarEntrada);
router.get('/', suprimentoController.listar);
router.get('/saldo', suprimentoController.saldo); // antes de /:id, para "saldo" não ser lido como id
router.get('/:id', suprimentoController.buscarPorId);
router.patch('/:id/status', suprimentoController.atualizarStatusTriagem);

module.exports = router;
