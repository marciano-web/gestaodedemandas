import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, User, Clock, Edit2, Save, X, AlertCircle } from 'lucide-react';
import { recalculateSubsequentDates } from '../utils/scheduleCalculator';

interface Employee {
  id: string;
  full_name: string;
}

interface DemandStage {
  id: string;
  name: string;
  estimated_hours: number;
  actual_hours: number;
  start_date: string;
  end_date: string;
  status: string;
  employee_id: string;
  employee_name: string;
  demand_service_id: string;
  order_index: number;
}

interface DemandService {
  id: string;
  service_name: string;
  stages: DemandStage[];
}

interface Demand {
  id: string;
  name: string;
  client: string;
  start_date: string;
  end_date: string;
  status: string;
  services: DemandService[];
}

export default function GanttView() {
  const [demands, setDemands] = useState<Demand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [editDates, setEditDates] = useState({ start: '', end: '' });

  useEffect(() => {
    loadDemands();
  }, []);

  async function loadDemands() {
    try {
      setLoading(true);

      const { data: demandsData, error: demandsError } = await supabase
        .from('demands')
        .select('*')
        .neq('status', 'cancelled')
        .order('start_date', { ascending: false });

      if (demandsError) throw demandsError;

      const demandsWithDetails = await Promise.all(
        (demandsData || []).map(async (demand) => {
          const { data: servicesData } = await supabase
            .from('demand_services')
            .select(`
              id,
              service_type_id,
              service_types (description)
            `)
            .eq('demand_id', demand.id)
            .order('order_index');

          const services = await Promise.all(
            (servicesData || []).map(async (service: any) => {
              const { data: stagesData } = await supabase
                .from('demand_stages')
                .select(`
                  id,
                  name,
                  estimated_hours,
                  actual_hours,
                  start_date,
                  end_date,
                  status,
                  employee_id,
                  demand_service_id,
                  order_index,
                  employees (full_name)
                `)
                .eq('demand_service_id', service.id)
                .order('order_index');

              return {
                id: service.id,
                service_name: service.service_types.description,
                stages: (stagesData || []).map((stage: any) => ({
                  id: stage.id,
                  name: stage.name,
                  estimated_hours: stage.estimated_hours,
                  actual_hours: stage.actual_hours || 0,
                  start_date: stage.start_date,
                  end_date: stage.end_date,
                  status: stage.status,
                  employee_id: stage.employee_id,
                  employee_name: stage.employees?.full_name || 'Não atribuído',
                  demand_service_id: stage.demand_service_id,
                  order_index: stage.order_index
                }))
              };
            })
          );

          return {
            id: demand.id,
            name: demand.name,
            client: demand.client,
            start_date: demand.start_date,
            end_date: demand.end_date,
            status: demand.status,
            services
          };
        })
      );

      setDemands(demandsWithDetails);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function getDateRange() {
    if (demands.length === 0) return { start: new Date(), end: new Date() };

    const allDates = demands.flatMap(d =>
      d.services.flatMap(s =>
        s.stages.flatMap(st => [new Date(st.start_date), new Date(st.end_date)])
      )
    );

    const start = new Date(Math.min(...allDates.map(d => d.getTime())));
    const end = new Date(Math.max(...allDates.map(d => d.getTime())));

    start.setDate(start.getDate() - 7);
    end.setDate(end.getDate() + 7);

    return { start, end };
  }

  function calculatePosition(startDate: string, endDate: string, rangeStart: Date, rangeEnd: Date) {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const rangeStartTime = rangeStart.getTime();
    const rangeEndTime = rangeEnd.getTime();
    const totalRange = rangeEndTime - rangeStartTime;

    const left = ((start - rangeStartTime) / totalRange) * 100;
    const width = ((end - start) / totalRange) * 100;

    return { left: `${Math.max(0, left)}%`, width: `${Math.max(1, width)}%` };
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'in_progress':
        return 'bg-blue-500';
      default:
        return 'bg-gray-400';
    }
  }

  function startEditingStage(stage: DemandStage) {
    setEditingStage(stage.id);
    setEditDates({
      start: stage.start_date,
      end: stage.end_date
    });
  }

  function cancelEditing() {
    setEditingStage(null);
    setEditDates({ start: '', end: '' });
  }

  async function saveStageDates(stage: DemandStage) {
    try {
      // Atualizar a etapa
      const { error: updateError } = await supabase
        .from('demand_stages')
        .update({
          start_date: editDates.start,
          end_date: editDates.end
        })
        .eq('id', stage.id);

      if (updateError) throw updateError;

      // Recalcular datas subsequentes
      await recalculateSubsequentDates(
        stage.demand_service_id,
        stage.id,
        new Date(editDates.end)
      );

      cancelEditing();
      await loadDemands();
    } catch (err: any) {
      setError(err.message);
    }
  }

  const { start: rangeStart, end: rangeEnd } = getDateRange();
  const months = getMonthsBetween(rangeStart, rangeEnd);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="p-6 border-b">
        <h2 className="text-2xl font-bold text-gray-800">Cronograma Gantt</h2>
      </div>

      {error && (
        <div className="m-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {demands.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Nenhuma demanda cadastrada</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          {/* Timeline header */}
          <div className="flex border-b bg-gray-50">
            <div className="w-80 flex-shrink-0 p-4 font-semibold text-gray-700 border-r">
              Demanda / Etapa
            </div>
            <div className="flex-1 min-w-[800px] relative">
              <div className="flex">
                {months.map((month, idx) => (
                  <div
                    key={idx}
                    className="flex-1 p-4 text-center text-sm font-semibold text-gray-700 border-r"
                  >
                    {month.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Demands and stages */}
          <div className="divide-y">
            {demands.map((demand) => (
              <div key={demand.id} className="bg-white">
                {/* Demand header */}
                <div className="flex border-b bg-gray-50">
                  <div className="w-80 flex-shrink-0 p-4 border-r">
                    <div className="font-semibold text-gray-800">{demand.name}</div>
                    {demand.client && (
                      <div className="text-sm text-gray-600 mt-1">{demand.client}</div>
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      {new Date(demand.start_date).toLocaleDateString()} - {new Date(demand.end_date).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-[800px]"></div>
                </div>

                {/* Services and stages */}
                {demand.services.map((service) => (
                  <div key={service.id}>
                    {service.stages.map((stage) => (
                      <div key={stage.id} className="flex hover:bg-gray-50 transition-colors">
                        <div className="w-80 flex-shrink-0 p-4 border-r">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-medium text-gray-700">{stage.name}</div>
                              <div className="text-sm text-gray-600 mt-1">
                                <div className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  {stage.employee_name}
                                </div>
                                <div className="flex items-center gap-1 mt-1">
                                  <Clock className="w-3 h-3" />
                                  {stage.actual_hours > 0
                                    ? `${stage.actual_hours.toFixed(1)}h / ${stage.estimated_hours}h`
                                    : `${stage.estimated_hours}h estimadas`}
                                </div>
                              </div>
                              {editingStage === stage.id && (
                                <div className="mt-2 space-y-2">
                                  <input
                                    type="date"
                                    value={editDates.start}
                                    onChange={(e) => setEditDates({ ...editDates, start: e.target.value })}
                                    className="w-full px-2 py-1 text-xs border rounded"
                                  />
                                  <input
                                    type="date"
                                    value={editDates.end}
                                    onChange={(e) => setEditDates({ ...editDates, end: e.target.value })}
                                    className="w-full px-2 py-1 text-xs border rounded"
                                  />
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => saveStageDates(stage)}
                                      className="flex-1 px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                                    >
                                      <Save className="w-3 h-3 mx-auto" />
                                    </button>
                                    <button
                                      onClick={cancelEditing}
                                      className="flex-1 px-2 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                                    >
                                      <X className="w-3 h-3 mx-auto" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                            {editingStage !== stage.id && (
                              <button
                                onClick={() => startEditingStage(stage)}
                                className="text-gray-400 hover:text-blue-600 p-1"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex-1 min-w-[800px] relative p-2">
                          <div
                            className={`absolute top-2 bottom-2 ${getStatusColor(stage.status)} rounded opacity-80 hover:opacity-100 transition-opacity cursor-pointer`}
                            style={calculatePosition(stage.start_date, stage.end_date, rangeStart, rangeEnd)}
                            title={`${stage.name}\n${new Date(stage.start_date).toLocaleDateString()} - ${new Date(stage.end_date).toLocaleDateString()}\n${stage.employee_name}`}
                          >
                            {stage.actual_hours > 0 && (
                              <div
                                className="absolute top-0 bottom-0 left-0 bg-blue-700 rounded-l"
                                style={{ width: `${(stage.actual_hours / stage.estimated_hours) * 100}%` }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getMonthsBetween(start: Date, end: Date): Array<{ label: string; date: Date }> {
  const months = [];
  const current = new Date(start);

  while (current <= end) {
    months.push({
      label: current.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
      date: new Date(current)
    });
    current.setMonth(current.getMonth() + 1);
  }

  return months;
}
