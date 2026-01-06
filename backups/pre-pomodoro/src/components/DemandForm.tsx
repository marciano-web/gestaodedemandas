import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, Plus, Trash2, Clock, User, Save, AlertCircle } from 'lucide-react';
import { autoAssignStages } from '../utils/scheduleCalculator';

interface ServiceType {
  id: string;
  description: string;
  average_ticket: number;
}

interface ServiceStage {
  id: string;
  name: string;
  estimated_hours: number;
  order_index: number;
}

interface SelectedService {
  service_type_id: string;
  service_name: string;
  stages: Array<{
    stage_id: string;
    name: string;
    estimated_hours: number;
    order_index: number;
  }>;
}

interface DemandFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function DemandForm({ onSuccess, onCancel }: DemandFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [selectedServices, setSelectedServices] = useState<SelectedService[]>([]);

  // Dados da demanda
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [client, setClient] = useState('');
  const [budget, setBudget] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadServiceTypes();
  }, []);

  async function loadServiceTypes() {
    try {
      const { data, error } = await supabase
        .from('service_types')
        .select('*')
        .order('description');

      if (error) throw error;
      setServiceTypes(data || []);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function loadServiceStages(serviceTypeId: string): Promise<ServiceStage[]> {
    const { data, error } = await supabase
      .from('service_stages')
      .select('*')
      .eq('service_type_id', serviceTypeId)
      .order('order_index');

    if (error) throw error;
    return data || [];
  }

  async function addService(serviceTypeId: string) {
    const serviceType = serviceTypes.find(s => s.id === serviceTypeId);
    if (!serviceType) return;

    // Verificar se já foi adicionado
    if (selectedServices.some(s => s.service_type_id === serviceTypeId)) {
      setError('Este serviço já foi adicionado');
      return;
    }

    try {
      const stages = await loadServiceStages(serviceTypeId);

      const newService: SelectedService = {
        service_type_id: serviceTypeId,
        service_name: serviceType.description,
        stages: stages.map(stage => ({
          stage_id: stage.id,
          name: stage.name,
          estimated_hours: stage.estimated_hours,
          order_index: stage.order_index
        }))
      };

      setSelectedServices([...selectedServices, newService]);
      setError('');
    } catch (err: any) {
      setError(err.message);
    }
  }

  function removeService(index: number) {
    setSelectedServices(selectedServices.filter((_, i) => i !== index));
  }

  function updateStageHours(serviceIndex: number, stageIndex: number, hours: number) {
    const updated = [...selectedServices];
    updated[serviceIndex].stages[stageIndex].estimated_hours = hours;
    setSelectedServices(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      setError('Nome da demanda é obrigatório');
      return;
    }

    if (selectedServices.length === 0) {
      setError('Adicione pelo menos um serviço');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Criar a demanda
      const { data: demand, error: demandError } = await supabase
        .from('demands')
        .insert({
          name,
          description,
          client,
          budget: parseFloat(budget) || 0,
          start_date: startDate,
          status: 'pending'
        })
        .select()
        .single();

      if (demandError) throw demandError;

      // 2. Criar os serviços da demanda
      for (let i = 0; i < selectedServices.length; i++) {
        const service = selectedServices[i];

        const { data: demandService, error: serviceError } = await supabase
          .from('demand_services')
          .insert({
            demand_id: demand.id,
            service_type_id: service.service_type_id,
            order_index: i
          })
          .select()
          .single();

        if (serviceError) throw serviceError;

        // 3. Criar as etapas do serviço
        const stagesData = service.stages.map(stage => ({
          demand_service_id: demandService.id,
          service_stage_id: stage.stage_id,
          name: stage.name,
          estimated_hours: stage.estimated_hours,
          order_index: stage.order_index,
          status: 'pending'
        }));

        const { data: createdStages, error: stagesError } = await supabase
          .from('demand_stages')
          .insert(stagesData)
          .select();

        if (stagesError) throw stagesError;

        // 4. Auto-distribuir etapas para colaboradores
        const stagesForAssignment = createdStages.map(stage => ({
          id: stage.id,
          estimated_hours: stage.estimated_hours,
          order_index: stage.order_index
        }));

        const assignments = await autoAssignStages(stagesForAssignment, new Date(startDate));

        // 5. Atualizar etapas com colaboradores e datas
        for (const assignment of assignments) {
          await supabase
            .from('demand_stages')
            .update({
              employee_id: assignment.employee_id,
              start_date: assignment.start_date.toISOString().split('T')[0],
              end_date: assignment.end_date.toISOString().split('T')[0]
            })
            .eq('id', assignment.stage_id);
        }
      }

      // 6. Atualizar data final da demanda
      const { data: allStages } = await supabase
        .from('demand_stages')
        .select('end_date')
        .in('demand_service_id', await getDemandServiceIds(demand.id))
        .order('end_date', { ascending: false })
        .limit(1);

      if (allStages && allStages.length > 0) {
        await supabase
          .from('demands')
          .update({ end_date: allStages[0].end_date })
          .eq('id', demand.id);
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function getDemandServiceIds(demandId: string): Promise<string[]> {
    const { data } = await supabase
      .from('demand_services')
      .select('id')
      .eq('demand_id', demandId);

    return data?.map(s => s.id) || [];
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Nova Demanda</h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informações básicas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nome da Demanda *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: Website para Cliente X"
              required
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descrição
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Descreva a demanda..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cliente
            </label>
            <input
              type="text"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Nome do cliente"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Orçamento (R$)
            </label>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
              step="0.01"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data de Início
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        {/* Adicionar serviços */}
        <div className="border-t pt-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Serviços</h3>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adicionar Serviço
            </label>
            <div className="flex gap-2">
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    addService(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Selecione um serviço...</option>
                {serviceTypes.map(service => (
                  <option key={service.id} value={service.id}>
                    {service.description}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista de serviços selecionados */}
          {selectedServices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Plus className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Nenhum serviço adicionado ainda</p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedServices.map((service, serviceIndex) => (
                <div key={serviceIndex} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-800">{service.service_name}</h4>
                    <button
                      type="button"
                      onClick={() => removeService(serviceIndex)}
                      className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700 mb-2">Etapas:</p>
                    {service.stages.map((stage, stageIndex) => (
                      <div key={stageIndex} className="flex items-center gap-3 bg-white p-3 rounded-lg">
                        <span className="flex-1 text-gray-700">{stage.name}</span>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <input
                            type="number"
                            value={stage.estimated_hours}
                            onChange={(e) => updateStageHours(serviceIndex, stageIndex, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                            step="0.5"
                            min="0"
                          />
                          <span className="text-sm text-gray-600">horas</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botões */}
        <div className="flex gap-4 pt-6 border-t">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Criando...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Criar Demanda
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
