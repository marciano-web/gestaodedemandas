-- ========================================
-- BACKUP COMPLETO DO BANCO DE DADOS
-- Data: 2026-01-05
-- ========================================
--
-- RESUMO:
-- - 5 colaboradores
-- - 6 tipos de serviço
-- - 12 estágios de serviço
-- - 176 entregas
-- - 48 registros de horas mensais
-- - 1 demanda
-- - 32 sessões pomodoro
-- - 35 tarefas pomodoro
-- ========================================

-- IMPORTANTE: Execute este backup em ordem
-- Desabilite triggers e constraints temporariamente se necessário

BEGIN;

-- ========================================
-- 1. LIMPAR DADOS EXISTENTES (CUIDADO!)
-- ========================================
-- Descomente as linhas abaixo se quiser LIMPAR tudo antes de restaurar
-- TRUNCATE TABLE time_tracking CASCADE;
-- TRUNCATE TABLE pomodoro_tasks CASCADE;
-- TRUNCATE TABLE pomodoro_sessions CASCADE;
-- TRUNCATE TABLE pomodoro_settings CASCADE;
-- TRUNCATE TABLE demand_stages CASCADE;
-- TRUNCATE TABLE demand_services CASCADE;
-- TRUNCATE TABLE demands CASCADE;
-- TRUNCATE TABLE employee_monthly_hours CASCADE;
-- TRUNCATE TABLE deliveries CASCADE;
-- TRUNCATE TABLE service_stages CASCADE;
-- TRUNCATE TABLE service_types CASCADE;
-- TRUNCATE TABLE employees CASCADE;

-- ========================================
-- 2. DADOS: EMPLOYEES
-- ========================================
-- Aguardando export...

COMMIT;

-- FIM DO BACKUP
