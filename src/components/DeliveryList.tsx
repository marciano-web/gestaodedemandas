import { useState, useEffect } from 'react';
import { List, Edit2, Trash2, X, Save, Filter, Calendar, User } from 'lucide-react';
import { supabase, ServiceStage, Employee } from '../lib/supabase';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

type Delivery = {
  id: string;
  employee_id: string;
  service_stage_id: string;
  delivery_date: string;
  hours_spent: number;
  quality_delivered: boolean;
  delivered_on_time: boolean;
  budget_number: string | null;
  client: string | null;
  observations: string | null;
  employees?: { full_name: string; position: string };
  service_stages?: {
    name: string;
    service_types?: { description: string };
  };
};

export function DeliveryList({ onUpdate }: { onUpdate: () => void }) {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [serviceStages, setServiceStages] = useState<(ServiceStage & { service_type_description: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
  const [periodType, setPeriodType] = useState<'annual' | 'monthly'>('annual');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [editForm, setEditForm] = useState({
    employee_id: '',
    service_stage_id: '',
    delivery_date: '',
    hours_spent: '',
    quality_delivered: true,
    delivered_on_time: true,
    budget_number: '',
    client: '',
    observations: '',
  });

  useEffect(() => {
    loadAvailableYears();
    loadEmployees();
    loadServiceStages();
  }, []);

  useEffect(() => {
    loadDeliveries();
  }, [selectedEmployee, periodType, selectedYear, selectedMonth]);

  const loadAvailableYears = async () => {
    const { data } = await supabase
      .from('deliveries')
      .select('delivery_date')
      .order('delivery_date', { ascending: false });

    if (data && data.length > 0) {
      const years = [...new Set(data.map(d => new Date(d.delivery_date).getFullYear()))];
      setAvailableYears(years.length > 0 ? years : [new Date().getFullYear()]);
    } else {
      setAvailableYears([new Date().getFullYear()]);
    }
  };

  const loadDeliveries = async () => {
    setLoading(true);

    let query = supabase
      .from('deliveries')
      .select(`
        *,
        employees (full_name, position),
        service_stages (
          name,
          service_types (description)
        )
      `);

    if (selectedEmployee !== 'all') {
      query = query.eq('employee_id', selectedEmployee);
    }

    if (periodType === 'monthly') {
      const startDate = new Date(selectedYear, selectedMonth - 1, 1).toISOString().split('T')[0];
      const endDate = new Date(selectedYear, selectedMonth, 0).toISOString().split('T')[0];
      query = query.gte('delivery_date', startDate).lte('delivery_date', endDate);
    } else {
      const startDate = `${selectedYear}-01-01`;
      const endDate = `${selectedYear}-12-31`;
      query = query.gte('delivery_date', startDate).lte('delivery_date', endDate);
    }

    query = query.order('delivery_date', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('Error loading deliveries:', error);
      return;
    }

    setDeliveries(data || []);
    setLoading(false);
  };

  const loadEmployees = async () => {
    const { data } = await supabase
      .from('employees')
      .select('*')
      .order('full_name');

    setEmployees(data || []);
  };

  const loadServiceStages = async () => {
    const { data } = await supabase
      .from('service_stages')
      .select(`
        *,
        service_types!inner (description)
      `)
      .order('service_type_id');

    const formattedData = data?.map(stage => ({
      ...stage,
      service_type_description: (stage.service_types as any).description
    })) || [];

    setServiceStages(formattedData);
  };

  const handleEdit = (delivery: Delivery) => {
    setEditingId(delivery.id);
    setEditForm({
      employee_id: delivery.employee_id,
      service_stage_id: delivery.service_stage_id,
      delivery_date: delivery.delivery_date,
      hours_spent: delivery.hours_spent.toString(),
      quality_delivered: delivery.quality_delivered,
      delivered_on_time: delivery.delivered_on_time,
      budget_number: delivery.budget_number || '',
      client: delivery.client || '',
      observations: delivery.observations || '',
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({
      employee_id: '',
      service_stage_id: '',
      delivery_date: '',
      hours_spent: '',
      quality_delivered: true,
      delivered_on_time: true,
      budget_number: '',
      client: '',
      observations: '',
    });
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const { error } = await supabase
        .from('deliveries')
        .update({
          employee_id: editForm.employee_id,
          service_stage_id: editForm.service_stage_id,
          delivery_date: editForm.delivery_date,
          hours_spent: parseFloat(editForm.hours_spent),
          quality_delivered: editForm.quality_delivered,
          delivered_on_time: editForm.delivered_on_time,
          budget_number: editForm.budget_number || null,
          client: editForm.client || null,
          observations: editForm.observations || null,
        })
        .eq('id', id);

      if (error) throw error;

      setEditingId(null);
      loadDeliveries();
      onUpdate();
    } catch (error) {
      console.error('Error updating delivery:', error);
      alert('Erro ao atualizar entrega');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta entrega?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('deliveries')
        .delete()
        .eq('id', id);

      if (error) throw error;

      loadDeliveries();
      onUpdate();
    } catch (error) {
      console.error('Error deleting delivery:', error);
      alert('Erro ao excluir entrega');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString + 'T00:00:00').toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-center text-gray-600">Carregando entregas...</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex items-center gap-2 mb-6">
        <List size={24} className="text-gray-700" />
        <h2 className="text-2xl font-bold text-gray-800">Demandas Entregues</h2>
      </div>

      <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-800">Filtros</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <User size={16} />
              Colaborador
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todos os Colaboradores</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Calendar size={16} />
              Período
            </label>
            <select
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value as 'annual' | 'monthly')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="annual">Anual</option>
              <option value="monthly">Mensal</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Ano
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {periodType === 'monthly' && (
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Mês
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {MONTHS.map((month, index) => (
                  <option key={index} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {deliveries.length === 0 ? (
        <p className="text-center text-gray-600 py-8">Nenhuma entrega registrada ainda</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Data</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Orçamento</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Cliente</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Colaborador</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Tipo de Serviço</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Etapa</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Horas</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Qualidade</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">No Prazo</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((delivery) => (
                <>
                  <tr key={delivery.id} className="border-b border-gray-100 hover:bg-gray-50">
                    {editingId === delivery.id ? (
                    <>
                      <td className="py-3 px-4">
                        <input
                          type="date"
                          value={editForm.delivery_date}
                          onChange={(e) => setEditForm({ ...editForm, delivery_date: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={editForm.budget_number}
                          onChange={(e) => setEditForm({ ...editForm, budget_number: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          placeholder="Orçamento"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={editForm.client}
                          onChange={(e) => setEditForm({ ...editForm, client: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          placeholder="Cliente"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={editForm.employee_id}
                          onChange={(e) => setEditForm({ ...editForm, employee_id: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          {employees.map((emp) => (
                            <option key={emp.id} value={emp.id}>
                              {emp.full_name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4" colSpan={2}>
                        <select
                          value={editForm.service_stage_id}
                          onChange={(e) => setEditForm({ ...editForm, service_stage_id: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          {serviceStages.map((stage) => (
                            <option key={stage.id} value={stage.id}>
                              {stage.service_type_description} - {stage.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          step="0.1"
                          value={editForm.hours_spent}
                          onChange={(e) => setEditForm({ ...editForm, hours_spent: e.target.value })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={editForm.quality_delivered}
                          onChange={(e) => setEditForm({ ...editForm, quality_delivered: e.target.checked })}
                          className="w-5 h-5"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={editForm.delivered_on_time}
                          onChange={(e) => setEditForm({ ...editForm, delivered_on_time: e.target.checked })}
                          className="w-5 h-5"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleSaveEdit(delivery.id)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Salvar"
                          >
                            <Save size={18} />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="p-2 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                            title="Cancelar"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-3 px-4 text-gray-700">{formatDate(delivery.delivery_date)}</td>
                      <td className="py-3 px-4 text-gray-700">
                        {delivery.budget_number || '-'}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {delivery.client || '-'}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <div className="font-medium text-gray-800">{delivery.employees?.full_name}</div>
                          <div className="text-sm text-gray-500">{delivery.employees?.position}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {(delivery.service_stages?.service_types as any)?.description}
                      </td>
                      <td className="py-3 px-4 text-gray-700">{delivery.service_stages?.name}</td>
                      <td className="py-3 px-4 text-gray-700">{delivery.hours_spent}h</td>
                      <td className="py-3 px-4 text-center">
                        {delivery.quality_delivered ? (
                          <span className="inline-block w-3 h-3 bg-green-500 rounded-full"></span>
                        ) : (
                          <span className="inline-block w-3 h-3 bg-red-500 rounded-full"></span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {delivery.delivered_on_time ? (
                          <span className="inline-block w-3 h-3 bg-green-500 rounded-full"></span>
                        ) : (
                          <span className="inline-block w-3 h-3 bg-red-500 rounded-full"></span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEdit(delivery)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Editar"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(delivery.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </>
                    )}
                  </tr>
                  {editingId === delivery.id ? (
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <td colSpan={10} className="py-2 px-4">
                        <div className="text-sm">
                          <label className="block font-medium text-gray-700 mb-1">Observações:</label>
                          <textarea
                            value={editForm.observations}
                            onChange={(e) => setEditForm({ ...editForm, observations: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            rows={2}
                            placeholder="Observações..."
                          />
                        </div>
                      </td>
                    </tr>
                  ) : (
                    delivery.observations && (
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <td colSpan={10} className="py-2 px-4">
                          <div className="text-sm">
                            <span className="font-medium text-gray-700">Observações: </span>
                            <span className="text-gray-600">{delivery.observations}</span>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
