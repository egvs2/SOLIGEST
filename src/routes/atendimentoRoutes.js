const { Router } = require('express');
const atendimentoController = require('../controllers/atendimentoController');

const router = Router();

router.post('/', atendimentoController.agendarAtendimento);
router.get('/', atendimentoController.listarAgenda);
// Antes de /:id, para "disponibilidade" não ser lido como id.
router.get('/disponibilidade', atendimentoController.consultarDisponibilidade);
router.get('/:id', atendimentoController.buscarPorId);
router.put('/:id', atendimentoController.reagendar);
router.patch('/:id/status', atendimentoController.alterarStatus);

module.exports = router;
