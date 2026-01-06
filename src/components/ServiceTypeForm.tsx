import { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Stage = {
  name: string;
  average_cost: number;
  estimated_hours: number;
  order_index: number;
};

export function ServiceTypeForm({ onSuccess }: { onSuccess: () => void }) {
  const [description, setDescription] = useState('');
  const [averageTicket, setAverageTicket] = useState('');
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(false);

  const addStage = () => {
    setStages([...stages, { name: '', average_cost: 0, estimated_hours: 0, order_index: stages.length }]);
  };

  const removeStage = (index: number) => {
    setStages(stages.filter((_, i) => i !== index));
  };

  const updateStage = (index: number, field: keyof Stage, value: string | number) => {
    const newStages = [...stages];
    newStages[index] = { ...newStages[index], [field]: value };
    setStages(newStages);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: serviceType, error: serviceError } = await supabase
        .from('service_types')
        .insert({
          description,
          average_ticket: parseFloat(averageTicket),
        })
        .select()
        .single();

      if (serviceError) throw serviceError;

      if (stages.length > 0 && serviceType) {
        const stagesData = stages.map((stage) => ({
          service_type_id: serviceType.id,
          name: stage.name,
          average_cost: stage.average_cost,
          estimated_hours: stage.estimated_hours,
          order_index: stage.order_index,
        }));

        const { error: stagesError } = await supabase
          .from('service_stages')
          .insert(stagesData);

        if (stagesError) throw stagesError;
      }

      setDescription('');
      setAverageTicket('');
      setStages([]);
      onSuccess();
    } catch (error) {
      console.error('Error creating service type:', error);
      alert('Erro ao criar tipo de serviço');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Cadastro de Tipo de Serviço</h2>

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
              <span className="font-medium text-gray-700">Etapa {index + 1}</span>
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

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 font-medium"
      >
        <Save size={20} />
        {loading ? 'Salvando...' : 'Salvar Tipo de Serviço'}
      </button>
    </form>
  );
}
