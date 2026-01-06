import { useState, useEffect } from 'react';
import { X, Save, Mail, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

interface Employee {
  id: string;
  full_name: string;
  position: string;
  monthly_cost: number;
  email: string | null;
  role: 'admin' | 'operator';
  auth_user_id: string | null;
}

interface EditEmployeeModalProps {
  employee: Employee;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditEmployeeModal({ employee, onClose, onSuccess }: EditEmployeeModalProps) {
  const [fullName, setFullName] = useState(employee.full_name);
  const [position, setPosition] = useState(employee.position);
  const [monthlyCost, setMonthlyCost] = useState(employee.monthly_cost.toString());
  const [monthlyHours, setMonthlyHours] = useState<{ [key: number]: string }>({});
  const [email, setEmail] = useState(employee.email || '');
  const [role, setRole] = useState<'admin' | 'operator'>(employee.role);
  const [hasAccess, setHasAccess] = useState(!!employee.email);
  const [loading, setLoading] = useState(false);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  useEffect(() => {
    loadMonthlyHours();
  }, []);

  const loadMonthlyHours = async () => {
    const { data, error } = await supabase
      .from('employee_monthly_hours')
      .select('*')
      .eq('employee_id', employee.id)
      .eq('year', currentYear);

    if (error) {
      console.error('Error loading monthly hours:', error);
      return;
    }

    const hoursMap: { [key: number]: string } = {};
    data?.forEach((record) => {
      hoursMap[record.month] = record.total_hours.toString();
    });
    setMonthlyHours(hoursMap);
  };

  const updateMonthlyHours = (month: number, hours: string) => {
    setMonthlyHours({ ...monthlyHours, [month]: hours });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const updates: any = {
        full_name: fullName,
        position: position,
        monthly_cost: parseFloat(monthlyCost),
        role: role,
        updated_at: new Date().toISOString(),
      };

      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error('Você precisa estar autenticado para realizar esta ação');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-employee-access`;

      if (hasAccess) {
        if (!email || !email.trim()) {
          alert('Por favor, informe um email válido.');
          setLoading(false);
          return;
        }

        const emailChanged = email !== employee.email;

        if (!employee.auth_user_id) {
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              employeeId: employee.id,
              action: 'create',
              email: email,
              fullName: fullName,
            }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'Erro ao criar acesso');
          }

          updates.email = email;
          updates.auth_user_id = result.authUserId;

        } else if (emailChanged) {
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              employeeId: employee.id,
              action: 'update',
              email: email,
              currentAuthUserId: employee.auth_user_id,
            }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'Erro ao atualizar email');
          }

          updates.email = email;
        }
      } else {
        if (employee.auth_user_id) {
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              employeeId: employee.id,
              action: 'delete',
              currentAuthUserId: employee.auth_user_id,
            }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'Erro ao remover acesso');
          }

          updates.email = null;
          updates.auth_user_id = null;
        }
      }

      const { error } = await supabase
        .from('employees')
        .update(updates)
        .eq('id', employee.id);

      if (error) throw error;

      await supabase
        .from('employee_monthly_hours')
        .delete()
        .eq('employee_id', employee.id)
        .eq('year', currentYear);

      const hoursData = Object.entries(monthlyHours)
        .filter(([_, hours]) => hours && parseFloat(hours) > 0)
        .map(([month, hours]) => ({
          employee_id: employee.id,
          year: currentYear,
          month: parseInt(month),
          total_hours: parseFloat(hours),
        }));

      if (hoursData.length > 0) {
        const { error: hoursError } = await supabase
          .from('employee_monthly_hours')
          .insert(hoursData);

        if (hoursError) throw hoursError;
      }

      alert('Colaborador atualizado com sucesso!');
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error updating employee:', error);
      alert('Erro ao atualizar colaborador: ' + (error.message || 'Erro desconhecido'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Editar Colaborador</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nome Completo *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Digite o nome completo"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Setor *
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Selecione um setor</option>
              <option value="Técnico">Técnico</option>
              <option value="Qualidade">Qualidade</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Custo Mensal (R$) *
            </label>
            <input
              type="number"
              step="0.01"
              value={monthlyCost}
              onChange={(e) => setMonthlyCost(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
            />
          </div>

          <div className="col-span-2 border-t border-gray-200 pt-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={20} className="text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-800">Horas Trabalhadas - {currentYear}</h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {MONTHS.map((month, index) => (
                <div key={index} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <label className="block text-gray-600 text-sm mb-1 font-medium">{month}</label>
                  <input
                    type="number"
                    step="0.5"
                    value={monthlyHours[index + 1] || ''}
                    onChange={(e) => updateMonthlyHours(index + 1, e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-2 border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Acesso ao Sistema
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Permitir que este colaborador faça login no sistema
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasAccess}
                  onChange={(e) => setHasAccess(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {hasAccess && (
              <div className="space-y-4 pl-4 border-l-2 border-blue-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required={hasAccess}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="email@exemplo.com"
                    />
                  </div>
                  {!employee.auth_user_id && (
                    <p className="mt-2 text-xs text-blue-600 bg-blue-50 p-2 rounded">
                      Uma senha temporária será gerada e enviada por email
                    </p>
                  )}
                  {employee.auth_user_id && email !== employee.email && (
                    <p className="mt-2 text-xs text-amber-600 bg-amber-50 p-2 rounded">
                      Atenção: Alterar o email afetará o login do usuário
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Perfil de Acesso *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'admin' | 'operator')}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="operator">Operador</option>
                    <option value="admin">Administrador</option>
                  </select>
                  <p className="mt-2 text-sm text-gray-500">
                    {role === 'admin'
                      ? 'Administradores têm acesso completo ao sistema'
                      : 'Operadores têm acesso limitado'}
                  </p>
                </div>
              </div>
            )}

            {!hasAccess && employee.auth_user_id && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">
                  <strong>Atenção:</strong> Desativar o acesso ao sistema irá remover permanentemente o usuário de autenticação. Esta ação não pode ser desfeita.
                </p>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium transition-colors disabled:bg-gray-400"
            >
              <Save size={20} />
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
