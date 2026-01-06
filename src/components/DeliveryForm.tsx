import { useState, useEffect } from 'react';
import { Save, Package } from 'lucide-react';
import { supabase, ServiceStage, Employee } from '../lib/supabase';

export function DeliveryForm({ onSuccess }: { onSuccess: () => void }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [serviceStages, setServiceStages] = useState<(ServiceStage & { service_type_description: string })[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [serviceStageId, setServiceStageId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [hoursSpent, setHoursSpent] = useState('');
  const [qualityDelivered, setQualityDelivered] = useState(true);
  const [deliveredOnTime, setDeliveredOnTime] = useState(true);
  const [budgetNumber, setBudgetNumber] = useState('');
  const [client, setClient] = useState('');
  const [observations, setObservations] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadEmployees();
    loadServiceStages();
  }, []);

  const loadEmployees = async () => {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('is_active', true)
      .order('full_name');

    if (error) {
      console.error('Error loading employees:', error);
      return;
    }

    setEmployees(data || []);
  };

  const loadServiceStages = async () => {
    const { data, error } = await supabase
      .from('service_stages')
      .select(`
        *,
        service_types!inner (description)
      `)
      .order('service_type_id');

    if (error) {
      console.error('Error loading service stages:', error);
      return;
    }

    const formattedData = data?.map(stage => ({
      ...stage,
      service_type_description: (stage.service_types as any).description
    })) || [];

    setServiceStages(formattedData);
  };

  const handleStageChange = (stageId: string) => {
    setServiceStageId(stageId);

    const selectedStage = serviceStages.find(s => s.id === stageId);
    if (selectedStage) {
      setHoursSpent(selectedStage.estimated_hours.toString());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('deliveries')
        .insert({
          employee_id: employeeId,
          service_stage_id: serviceStageId,
          delivery_date: deliveryDate,
          hours_spent: parseFloat(hoursSpent),
          quality_delivered: qualityDelivered,
          delivered_on_time: deliveredOnTime,
          budget_number: budgetNumber || null,
          client: client || null,
          observations: observations || null,
        });

      if (error) throw error;

      setEmployeeId('');
      setServiceStageId('');
      setDeliveryDate('');
      setHoursSpent('');
      setQualityDelivered(true);
      setDeliveredOnTime(true);
      setBudgetNumber('');
      setClient('');
      setObservations('');
      onSuccess();
    } catch (error) {
      console.error('Error creating delivery:', error);
      alert('Erro ao registrar entrega');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex items-center gap-2 mb-6">
        <Package size={24} className="text-gray-700" />
        <h2 className="text-2xl font-bold text-gray-800">Cadastro de Entrega</h2>
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Colaborador</label>
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        >
          <option value="">Selecione um colaborador</option>
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.full_name} - {employee.position}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Etapa do Serviço</label>
        <select
          value={serviceStageId}
          onChange={(e) => handleStageChange(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        >
          <option value="">Selecione uma etapa</option>
          {serviceStages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.service_type_description} - {stage.name} ({stage.estimated_hours}h)
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-gray-700 font-medium mb-2">Número do Orçamento</label>
          <input
            type="text"
            value={budgetNumber}
            onChange={(e) => setBudgetNumber(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Ex: ORC-2024-001"
          />
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2">Cliente</label>
          <input
            type="text"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Nome do cliente"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Data da Entrega</label>
        <input
          type="date"
          value={deliveryDate}
          onChange={(e) => setDeliveryDate(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 font-medium mb-2">Horas Gastas</label>
        <input
          type="number"
          step="0.1"
          value={hoursSpent}
          onChange={(e) => setHoursSpent(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
          required
        />
        <p className="text-sm text-gray-500 mt-1">
          Valor preenchido automaticamente com base na etapa selecionada
        </p>
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 font-medium mb-2">Observações</label>
        <textarea
          value={observations}
          onChange={(e) => setObservations(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={3}
          placeholder="Informações adicionais sobre a entrega..."
        />
      </div>

      <div className="mb-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
        <div className="flex items-center gap-3 mb-3">
          <input
            type="checkbox"
            id="quality"
            checked={qualityDelivered}
            onChange={(e) => setQualityDelivered(e.target.checked)}
            className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="quality" className="text-gray-700 font-medium">
            Entregue com qualidade
          </label>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="onTime"
            checked={deliveredOnTime}
            onChange={(e) => setDeliveredOnTime(e.target.checked)}
            className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="onTime" className="text-gray-700 font-medium">
            Entregue no prazo
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 font-medium"
      >
        <Save size={20} />
        {loading ? 'Salvando...' : 'Registrar Entrega'}
      </button>
    </form>
  );
}
