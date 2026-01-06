import { useState, useEffect } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { EditServiceModal } from './EditServiceModal';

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
  created_at: string;
  stages: ServiceStage[];
};

export function ServiceList() {
  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingService, setEditingService] = useState<ServiceType | null>(null);

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const { data: servicesData, error: servicesError } = await supabase
        .from('service_types')
        .select('*')
        .order('created_at', { ascending: false });

      if (servicesError) throw servicesError;

      const servicesWithStages = await Promise.all(
        (servicesData || []).map(async (service) => {
          const { data: stagesData } = await supabase
            .from('service_stages')
            .select('*')
            .eq('service_type_id', service.id)
            .order('order_index', { ascending: true });

          return {
            ...service,
            stages: stagesData || [],
          };
        })
      );

      setServices(servicesWithStages);
    } catch (error) {
      console.error('Error loading services:', error);
      alert('Erro ao carregar serviços');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (service: ServiceType) => {
    if (!confirm(`Tem certeza que deseja excluir o serviço "${service.description}"?\n\nIsso também excluirá todas as suas etapas.`)) {
      return;
    }

    try {
      const { error: stagesError } = await supabase
        .from('service_stages')
        .delete()
        .eq('service_type_id', service.id);

      if (stagesError) throw stagesError;

      const { error: serviceError } = await supabase
        .from('service_types')
        .delete()
        .eq('id', service.id);

      if (serviceError) throw serviceError;

      alert('Serviço excluído com sucesso!');
      loadServices();
    } catch (error) {
      console.error('Error deleting service:', error);
      alert('Erro ao excluir serviço');
    }
  };

  const handleEditSuccess = () => {
    setEditingService(null);
    loadServices();
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-center text-gray-600">Carregando serviços...</p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Serviços Cadastrados</h2>

        {services.length === 0 ? (
          <p className="text-center text-gray-600 py-8">Nenhum serviço cadastrado ainda.</p>
        ) : (
          <div className="space-y-4">
            {services.map((service) => (
              <div
                key={service.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-gray-800 mb-1">
                      {service.description}
                    </h3>
                    <p className="text-gray-600">
                      Ticket Médio: <span className="font-medium text-green-600">
                        R$ {service.average_ticket.toFixed(2)}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingService(service)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Editar"
                    >
                      <Edit2 size={20} />
                    </button>
                    <button
                      onClick={() => handleDelete(service)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Excluir"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>

                {service.stages.length > 0 && (
                  <div className="mt-4 bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-700 mb-3">Etapas:</h4>
                    <div className="space-y-2">
                      {service.stages.map((stage, index) => (
                        <div
                          key={stage.id}
                          className="flex items-center justify-between bg-white p-3 rounded border border-gray-200"
                        >
                          <div className="flex items-center gap-3">
                            <span className="bg-blue-100 text-blue-800 font-semibold px-3 py-1 rounded text-sm">
                              {index + 1}
                            </span>
                            <span className="font-medium text-gray-800">{stage.name}</span>
                          </div>
                          <div className="flex gap-4 text-sm text-gray-600">
                            <span>
                              Custo: <span className="font-medium text-green-600">
                                R$ {stage.average_cost.toFixed(2)}
                              </span>
                            </span>
                            <span>
                              Tempo: <span className="font-medium text-blue-600">
                                {stage.estimated_hours}h
                              </span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {editingService && (
        <EditServiceModal
          service={editingService}
          onClose={() => setEditingService(null)}
          onSuccess={handleEditSuccess}
        />
      )}
    </>
  );
}
