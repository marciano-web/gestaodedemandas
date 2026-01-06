import { supabase } from '../lib/supabase';

export interface Employee {
  id: string;
  full_name: string;
  weekly_hours: number;
}

export interface DemandStage {
  id: string;
  name: string;
  estimated_hours: number;
  start_date: string | null;
  end_date: string | null;
  employee_id: string | null;
  order_index: number;
}

export interface EmployeeAvailability {
  employee_id: string;
  employee_name: string;
  next_available_date: Date;
  hours_available: number;
}

/**
 * Calcula a próxima data disponível considerando fins de semana
 */
export function getNextWorkingDate(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();

  // Se for sábado (6), pula para segunda
  if (day === 6) {
    result.setDate(result.getDate() + 2);
  }
  // Se for domingo (0), pula para segunda
  else if (day === 0) {
    result.setDate(result.getDate() + 1);
  }

  return result;
}

/**
 * Adiciona dias úteis a uma data (pula fins de semana)
 */
export function addWorkingDays(date: Date, days: number): Date {
  const result = new Date(date);
  let addedDays = 0;

  while (addedDays < days) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();

    // Conta apenas dias úteis (segunda a sexta)
    if (day !== 0 && day !== 6) {
      addedDays++;
    }
  }

  return result;
}

/**
 * Calcula quantos dias úteis são necessários baseado em horas e carga horária diária
 */
export function calculateWorkingDays(hours: number, dailyHours: number): number {
  return Math.ceil(hours / dailyHours);
}

/**
 * Busca todas as etapas agendadas de um colaborador a partir de uma data
 */
async function getEmployeeScheduledStages(employeeId: string, fromDate: Date): Promise<DemandStage[]> {
  const { data, error } = await supabase
    .from('demand_stages')
    .select('*')
    .eq('employee_id', employeeId)
    .gte('start_date', fromDate.toISOString().split('T')[0])
    .order('start_date', { ascending: true });

  if (error) throw error;
  return data || [];
}

/**
 * Calcula a disponibilidade de todos os colaboradores
 */
export async function calculateEmployeeAvailability(startDate: Date): Promise<EmployeeAvailability[]> {
  // Buscar todos os colaboradores ativos
  const { data: employees, error: empError } = await supabase
    .from('employees')
    .select('id, full_name, weekly_hours, status')
    .neq('status', 'inactive')
    .order('full_name');

  if (empError) throw empError;
  if (!employees || employees.length === 0) return [];

  const availability: EmployeeAvailability[] = [];

  for (const employee of employees) {
    const weeklyHours = employee.weekly_hours || 40;
    const dailyHours = weeklyHours / 5; // Assumindo 5 dias úteis por semana

    // Buscar etapas já agendadas
    const scheduledStages = await getEmployeeScheduledStages(employee.id, startDate);

    let nextAvailable = getNextWorkingDate(new Date(startDate));

    // Se tem etapas agendadas, encontrar a próxima data livre
    if (scheduledStages.length > 0) {
      const lastStage = scheduledStages[scheduledStages.length - 1];
      if (lastStage.end_date) {
        const lastEndDate = new Date(lastStage.end_date);
        lastEndDate.setDate(lastEndDate.getDate() + 1); // Próximo dia após o término
        nextAvailable = getNextWorkingDate(lastEndDate);
      }
    }

    availability.push({
      employee_id: employee.id,
      employee_name: employee.full_name,
      next_available_date: nextAvailable,
      hours_available: dailyHours
    });
  }

  // Ordenar por disponibilidade (quem está disponível primeiro)
  return availability.sort((a, b) =>
    a.next_available_date.getTime() - b.next_available_date.getTime()
  );
}

/**
 * Auto-distribui etapas para colaboradores disponíveis
 */
export async function autoAssignStages(
  stages: Array<{ id: string; estimated_hours: number; order_index: number }>,
  startDate: Date
): Promise<Array<{ stage_id: string; employee_id: string; start_date: Date; end_date: Date }>> {
  const availability = await calculateEmployeeAvailability(startDate);

  if (availability.length === 0) {
    throw new Error('Nenhum colaborador disponível');
  }

  const assignments: Array<{ stage_id: string; employee_id: string; start_date: Date; end_date: Date }> = [];

  // Ordenar etapas por ordem
  const sortedStages = [...stages].sort((a, b) => a.order_index - b.order_index);

  for (const stage of sortedStages) {
    // Pegar o colaborador com menor data disponível
    const employee = availability[0];

    // Calcular horas diárias baseado na carga horária semanal
    const dailyHours = employee.hours_available;

    // Calcular quantos dias úteis serão necessários
    const workingDays = calculateWorkingDays(stage.estimated_hours, dailyHours);

    // Calcular datas
    const stageStartDate = getNextWorkingDate(employee.next_available_date);
    const stageEndDate = addWorkingDays(stageStartDate, workingDays - 1);

    assignments.push({
      stage_id: stage.id,
      employee_id: employee.employee_id,
      start_date: stageStartDate,
      end_date: stageEndDate
    });

    // Atualizar disponibilidade do colaborador
    const nextDay = new Date(stageEndDate);
    nextDay.setDate(nextDay.getDate() + 1);
    employee.next_available_date = getNextWorkingDate(nextDay);

    // Reordenar availability
    availability.sort((a, b) =>
      a.next_available_date.getTime() - b.next_available_date.getTime()
    );
  }

  return assignments;
}

/**
 * Recalcula datas de todas as etapas subsequentes quando uma data é alterada
 */
export async function recalculateSubsequentDates(
  demandServiceId: string,
  changedStageId: string,
  newEndDate: Date
): Promise<void> {
  // Buscar a etapa alterada
  const { data: changedStage, error: stageError } = await supabase
    .from('demand_stages')
    .select('order_index, employee_id')
    .eq('id', changedStageId)
    .single();

  if (stageError) throw stageError;

  // Buscar todas as etapas subsequentes
  const { data: subsequentStages, error: subsError } = await supabase
    .from('demand_stages')
    .select('*')
    .eq('demand_service_id', demandServiceId)
    .gt('order_index', changedStage.order_index)
    .order('order_index');

  if (subsError) throw subsError;
  if (!subsequentStages || subsequentStages.length === 0) return;

  // Buscar informações do colaborador para calcular horas diárias
  let currentDate = new Date(newEndDate);
  currentDate.setDate(currentDate.getDate() + 1); // Próximo dia após o término
  currentDate = getNextWorkingDate(currentDate);

  // Atualizar cada etapa subsequente
  for (const stage of subsequentStages) {
    let dailyHours = 8; // Padrão

    if (stage.employee_id) {
      const { data: employee } = await supabase
        .from('employees')
        .select('weekly_hours')
        .eq('id', stage.employee_id)
        .single();

      if (employee) {
        dailyHours = (employee.weekly_hours || 40) / 5;
      }
    }

    const workingDays = calculateWorkingDays(stage.estimated_hours, dailyHours);
    const stageStartDate = getNextWorkingDate(currentDate);
    const stageEndDate = addWorkingDays(stageStartDate, workingDays - 1);

    // Atualizar etapa
    await supabase
      .from('demand_stages')
      .update({
        start_date: stageStartDate.toISOString().split('T')[0],
        end_date: stageEndDate.toISOString().split('T')[0]
      })
      .eq('id', stage.id);

    // Próxima etapa começa no dia seguinte
    currentDate = new Date(stageEndDate);
    currentDate.setDate(currentDate.getDate() + 1);
  }
}

/**
 * Calcula o tempo total gasto em uma etapa pelos timers
 */
export async function calculateActualHours(stageId: string): Promise<number> {
  const { data, error } = await supabase
    .from('time_tracking')
    .select('duration_minutes')
    .eq('demand_stage_id', stageId);

  if (error) throw error;
  if (!data || data.length === 0) return 0;

  const totalMinutes = data.reduce((sum, record) => sum + (record.duration_minutes || 0), 0);
  return totalMinutes / 60; // Converter para horas
}
