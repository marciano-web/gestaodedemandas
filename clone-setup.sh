#!/bin/bash

# Script de Setup para Clonagem dos Ambientes
# Sistema de Gestão de Demandas

echo "=============================================="
echo "Setup de Ambientes - Gestão de Demandas"
echo "=============================================="
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Função para verificar se comando existe
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Verificar Node.js
echo -e "${YELLOW}Verificando pré-requisitos...${NC}"
if ! command_exists node; then
    echo -e "${RED}✗ Node.js não encontrado. Instale em https://nodejs.org${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js instalado$(node --version)${NC}"

# Verificar npm
if ! command_exists npm; then
    echo -e "${RED}✗ npm não encontrado${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm instalado$(npm --version)${NC}"

# Verificar Git
if ! command_exists git; then
    echo -e "${RED}✗ Git não encontrado. Instale em https://git-scm.com${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Git instalado$(git --version)${NC}"

# Verificar Supabase CLI
if ! command_exists supabase; then
    echo -e "${YELLOW}⚠ Supabase CLI não encontrado${NC}"
    echo -e "${YELLOW}Instalando...${NC}"
    npm install -g supabase
    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ Falha ao instalar Supabase CLI${NC}"
        exit 1
    fi
fi
echo -e "${GREEN}✓ Supabase CLI instalado${NC}"

echo ""
echo "=============================================="
echo "Escolha o ambiente para configurar:"
echo "=============================================="
echo "1) Técnicos"
echo "2) Comercial/Administrativo"
echo "3) Ambos"
echo ""
read -p "Opção [1-3]: " opcao

# Função para setup de um ambiente
setup_environment() {
    local env_name=$1
    local dir_name=$2
    local env_file=$3

    echo ""
    echo -e "${YELLOW}=============================================="
    echo "Configurando: $env_name"
    echo -e "==============================================${NC}"
    echo ""

    # Criar diretório
    echo -e "${YELLOW}Criando diretório $dir_name...${NC}"
    mkdir -p ~/$dir_name

    # Copiar arquivos
    echo -e "${YELLOW}Copiando arquivos...${NC}"
    cp -r . ~/$dir_name/

    # Entrar no diretório
    cd ~/$dir_name

    # Limpar node_modules e dist
    rm -rf node_modules dist

    # Copiar template .env
    if [ -f "$env_file" ]; then
        cp "$env_file" .env.example
        echo -e "${GREEN}✓ Template .env criado${NC}"
    fi

    echo ""
    echo -e "${YELLOW}Agora você precisa:${NC}"
    echo "1. Criar um projeto no Supabase (https://supabase.com)"
    echo "2. Obter as credenciais (URL e anon key)"
    echo ""
    read -p "Pressione ENTER quando tiver as credenciais..."

    echo ""
    read -p "Cole a URL do Supabase: " supabase_url
    read -p "Cole a chave anon: " supabase_key
    read -p "Cole o Project Reference ID: " project_ref

    # Criar arquivo .env
    cat > .env << EOF
VITE_SUPABASE_URL=$supabase_url
VITE_SUPABASE_ANON_KEY=$supabase_key
EOF

    echo -e "${GREEN}✓ Arquivo .env criado${NC}"

    # Instalar dependências
    echo ""
    echo -e "${YELLOW}Instalando dependências...${NC}"
    npm install

    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ Falha ao instalar dependências${NC}"
        return 1
    fi

    echo -e "${GREEN}✓ Dependências instaladas${NC}"

    # Fazer login no Supabase (se necessário)
    echo ""
    echo -e "${YELLOW}Configurando Supabase CLI...${NC}"
    echo "Você será redirecionado para fazer login no navegador"
    read -p "Pressione ENTER para continuar..."

    supabase login

    # Linkar projeto
    echo ""
    echo -e "${YELLOW}Linkando com projeto Supabase...${NC}"
    supabase link --project-ref "$project_ref"

    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ Falha ao linkar projeto${NC}"
        return 1
    fi

    # Executar migrações
    echo ""
    echo -e "${YELLOW}Executando migrações do banco de dados...${NC}"
    supabase db push

    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ Falha ao executar migrações${NC}"
        return 1
    fi

    echo -e "${GREEN}✓ Migrações executadas com sucesso${NC}"

    # Build
    echo ""
    echo -e "${YELLOW}Fazendo build do projeto...${NC}"
    npm run build

    if [ $? -ne 0 ]; then
        echo -e "${RED}✗ Falha no build${NC}"
        return 1
    fi

    echo -e "${GREEN}✓ Build concluído${NC}"

    echo ""
    echo -e "${GREEN}=============================================="
    echo "✓ Ambiente $env_name configurado!"
    echo -e "==============================================${NC}"
    echo ""
    echo "Próximos passos:"
    echo "1. No Supabase, vá em Authentication > Providers > Email"
    echo "2. Desmarque 'Confirm email' e salve"
    echo "3. Execute 'npm run dev' para testar localmente"
    echo "4. Arraste a pasta 'dist' para o Netlify para deploy"
    echo ""
    echo "Localização: ~/$dir_name"
    echo ""
}

case $opcao in
    1)
        setup_environment "Técnicos" "gestao-demandas-tecnicos" ".env.tecnicos.example"
        ;;
    2)
        setup_environment "Comercial/Administrativo" "gestao-demandas-comercial" ".env.comercial.example"
        ;;
    3)
        setup_environment "Técnicos" "gestao-demandas-tecnicos" ".env.tecnicos.example"
        setup_environment "Comercial/Administrativo" "gestao-demandas-comercial" ".env.comercial.example"
        ;;
    *)
        echo -e "${RED}Opção inválida${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}=============================================="
echo "✓ Setup concluído!"
echo -e "==============================================${NC}"
echo ""
echo "Consulte o arquivo SETUP_AMBIENTES.md para mais detalhes"
