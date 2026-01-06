import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

type ServiceStage = {
  id: string;
  name: string;
  average_cost: number;
  estimated_hours: number;
  order_index: number;
};

type ServiceType = {
  id: string;
  description: string;
  average_ticket: number;
  stages: ServiceStage[];
};

type Props = {
  service: ServiceType;
  onClose: () => void;
  onSuccess: () => void;
};

type EditableStage = {
  id?: string;
  name: string;
  average_cost: number;
  estimated_hours: number;
  order_index: number;
  isNew?: boolean;
};

export function EditServiceModal({ service, onClose, onSuccess }: Props) {
  const [description, setDescription] = useState(service.description);
  const [averageTicket, setAverageTicket] = useState(String(service.average_ticket));
  const [stages, setStages] = useState<EditableStage[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setStages(service.stages.map(stage => ({ ...stage, isNew: false })));
  }, [service]);

  const addStage = () => {
    setStages([
      ...stages,
      {
        name: '',
        average_cost: 0,
        estimated_hours: 0,
        order_index: stages.length,
        isNew: true,
      },
    ]);
  };

  const removeStage = async (index: number) => {
    const stage = stages[index];

    if (stage.id && !stage.isNew) {
      if (!confirm('Tem certeza que deseja excluir esta etapa?')) {
        return;
      }

      try {
        const { error } = await supabase
          .from('service_stages')
          .delete()
          .eq('id', stage.id);

        if (error) throw error;
      } catch (error) {
        console.error('Error deleting stage:', error);
        alert('Erro ao excluir etapa');
        return;
      }
    }

    setStages(stages.filter((_, i) => i !== index).map((s, i) => ({ ...s, order_index: i })));
  };

  const updateStage = (index: number, field: keyof EditableStage, value: string | number) => {
    const newStages = [...stages];
    newStages[index] = { ...newStages[index], [field]: value };
    setStages(newStages);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error: serviceError } = await supabase
        .from('service_types')
        .update({
          description,
          average_ticket: parseFloat(averageTicket),
        })
        .eq('id', service.id);

      if (serviceError) throw serviceError;

      for (const stage of stages) {
        if (stage.isNew) {
          const { error: insertError } = await supabase
            .from('service_stages')
            .insert({
              service_type_id: service.id,
              name: stage.name,
              average_cost: stage.average_cost,
              estimated_hours: stage.estimated_hours,
              order_index: stage.order_index,
            });

          if (insertError) throw insertError;
        } else if (stage.id) {
          const { error: updateError } = await supabase
            .from('service_stages')
            .update({
              name: stage.name,
              average_cost: stage.average_cost,
              estimated_hours: stage.estimated_hours,
              order_index: stage.order_index,
            })
            .eq('id', stage.id);

          if (updateError) throw updateError;
        }
      }

      alert('Serviço atualizado com sucesso!');
      onSuccess();
    } catch (error) {
      console.error('Error updating service:', error);
      alert('Erro ao atualizar serviço');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">Editar Serviço</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">Descrição do Serviço</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">Ticket Médio (R$)</label>
            <input
              type="number"
              step="0.01"
              value={averageTicket}
              onChange={(e) => setAverageTicket(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-800">Etapas do Serviço</h3>
              <button
                type="button"
                onClick={addStage}
                className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Plus size={20} />
                Adicionar Etapa
              </button>
            </div>

            {stages.map((stage, index) => (
              <div key={index} className="bg-gray-50 p-4 rounded-lg mb-4 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-700">
                    Etapa {index + 1} {stage.isNew && <span className="text-green-600 text-sm">(Nova)</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeStage(index)}
                    className="text-red-500 hover:text-red-700 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-gray-600 text-sm mb-1">Nome da Etapa</label>
                    <input
                      type="text"
                      value={stage.name}
                      onChange={(e) => updateStage(index, 'name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-600 text-sm mb-1">Custo Médio (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={stage.average_cost}
                      onChange={(e) => updateStage(index, 'average_cost', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-600 text-sm mb-1">Tempo Estimado (horas)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={stage.estimated_hours}
                      onChange={(e) => updateStage(index, 'estimated_hours', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 font-medium"
            >
              <Save size={20} />
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
