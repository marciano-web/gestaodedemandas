#!/bin/bash

# Script para preparar o projeto para envio ao GitHub
# Execute com: bash prepare-for-github.sh

echo "🚀 Preparando projeto para GitHub..."
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Verificar se Git está instalado
if ! command -v git &> /dev/null; then
    echo -e "${RED}❌ Git não está instalado!${NC}"
    echo "Instale o Git em: https://git-scm.com/downloads"
    exit 1
fi

# Verificar se estamos na pasta correta
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Erro: Execute este script na pasta raiz do projeto!${NC}"
    exit 1
fi

# Verificar se .env existe
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  Arquivo .env não encontrado${NC}"
    echo "Você precisará configurar as variáveis de ambiente no Railway"
else
    echo -e "${GREEN}✅ Arquivo .env encontrado (será ignorado pelo Git)${NC}"
fi

# Verificar se .env.example existe
if [ ! -f ".env.example" ]; then
    echo -e "${YELLOW}⚠️  Arquivo .env.example não encontrado${NC}"
else
    echo -e "${GREEN}✅ Arquivo .env.example encontrado${NC}"
fi

# Verificar se README existe
if [ ! -f "README.md" ]; then
    echo -e "${YELLOW}⚠️  README.md não encontrado${NC}"
else
    echo -e "${GREEN}✅ README.md encontrado${NC}"
fi

# Inicializar Git se necessário
if [ ! -d ".git" ]; then
    echo ""
    echo "📦 Inicializando repositório Git..."
    git init
    echo -e "${GREEN}✅ Git inicializado${NC}"
else
    echo -e "${GREEN}✅ Repositório Git já existe${NC}"
fi

# Adicionar todos os arquivos
echo ""
echo "📝 Adicionando arquivos ao Git..."
git add .

# Verificar o que será commitado
echo ""
echo "📋 Arquivos que serão enviados:"
git status --short

# Verificar se .env está sendo ignorado
if git ls-files --error-unmatch .env 2>/dev/null; then
    echo -e "${RED}❌ ATENÇÃO: O arquivo .env está sendo commitado!${NC}"
    echo "Isso NÃO deveria acontecer. Verifique seu .gitignore"
    exit 1
else
    echo -e "${GREEN}✅ Arquivo .env está sendo ignorado (correto!)${NC}"
fi

echo ""
echo "📊 Resumo:"
echo "  - Arquivos adicionados ao Git"
echo "  - .env está sendo ignorado"
echo "  - Pronto para commit e push"

echo ""
echo "🎯 Próximos passos:"
echo ""
echo "1. Faça o primeiro commit:"
echo -e "   ${YELLOW}git commit -m \"Initial commit - Sistema de gestão com Pomodoro\"${NC}"
echo ""
echo "2. Crie um repositório no GitHub:"
echo "   https://github.com/new"
echo ""
echo "3. Adicione o repositório remoto:"
echo -e "   ${YELLOW}git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git${NC}"
echo ""
echo "4. Envie o código:"
echo -e "   ${YELLOW}git branch -M main${NC}"
echo -e "   ${YELLOW}git push -u origin main${NC}"
echo ""
echo "5. Configure o Railway:"
echo "   - Acesse: https://railway.app"
echo "   - Deploy from GitHub repo"
echo "   - Configure as variáveis de ambiente"
echo ""
echo -e "${GREEN}✨ Projeto preparado com sucesso!${NC}"
