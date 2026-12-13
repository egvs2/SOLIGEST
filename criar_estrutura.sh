#!/usr/bin/bash

arquivos=(
  "src/config/database.js"
  "src/models/index.js"
  "src/models/GestorONG.js"
  "src/models/Voluntario.js"
  "src/models/Suprimento.js"
  "src/models/DoacaoFinanceira.js"
  "src/models/AtendimentoSocial.js"
  "src/controllers/authController.js"
  "src/controllers/voluntarioController.js"
  "src/controllers/suprimentoController.js"
  "src/controllers/atendimentoController.js"
  "src/middlewares/authMiddleware.js"
  "src/routes/authRoutes.js"
  "src/routes/voluntarioRoutes.js"
  "src/routes/suprimentoRoutes.js"
  "src/routes/atendimentoRoutes.js"
)

for arquivo in "${arquivos[@]}"; do
    #Cria a pasta se ela não existir
    mkdir -p "$(dirname "$arquivo")"
    # Criar arquivo se ele não existir (Não apaga se ele existir)
    touch "$arquivo"
    echo "Criado: $arquivo"
done

# Cria só a pasta do frontend
mkdir -p "src/frontend/"
echo "Criado: src/frontend"