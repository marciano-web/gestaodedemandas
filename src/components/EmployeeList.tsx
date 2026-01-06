import { useState, useEffect } from 'react';
import { Users, Lock, UserX, UserCheck, Mail, Edit } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { EditEmployeeModal } from './EditEmployeeModal';

interface Employee {
  id: string;
  full_name: string;
  position: string;
  monthly_cost: number;
  email: string | null;
  role: 'admin' | 'operator';
  is_active: boolean;
  auth_user_id: string | null;
  created_at: string;
}

export function EmployeeList() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('full_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (employee: Employee) => {
    if (!employee.email || !employee.auth_user_id) {
      alert('Este colaborador não possui acesso ao sistema.');
      return;
    }

    if (!confirm(`Deseja resetar a senha de ${employee.full_name}?\n\nUma nova senha temporária será gerada e enviada por email.`)) {
      return;
    }

    setActionLoading(employee.id);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error('Você precisa estar autenticado para realizar esta ação');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-employee-access`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          employeeId: employee.id,
          action: 'reset_password',
          email: employee.email,
          fullName: employee.full_name,
          currentAuthUserId: employee.auth_user_id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao resetar senha');
      }

      if (result.credentials) {
        alert(`Senha resetada com sucesso!\n\n⚠️ ATENÇÃO: O email não pôde ser enviado.\n\nNOVA SENHA TEMPORÁRIA:\n${result.credentials.password}\n\nCompartilhe esta senha com ${employee.full_name} de forma segura!`);
      } else {
        alert(`Senha resetada com sucesso!\n\nUm email foi enviado para ${employee.email} com a nova senha temporária.`);
      }
    } catch (error: any) {
      console.error('Error resetting password:', error);
      alert('Erro ao resetar senha: ' + (error.message || 'Erro desconhecido'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleActive = async (employee: Employee) => {
    const action = employee.is_active ? 'inativar' : 'ativar';
    const actionPast = employee.is_active ? 'inativado' : 'ativado';

    if (!confirm(`Deseja ${action} ${employee.full_name}?\n\n${employee.is_active ? 'Usuários inativos não aparecem nos indicadores e não podem fazer login.' : 'O usuário voltará a aparecer nos indicadores e poderá fazer login.'}`)) {
      return;
    }

    setActionLoading(employee.id);

    try {
      const { error } = await supabase
        .from('employees')
        .update({ is_active: !employee.is_active })
        .eq('id', employee.id);

      if (error) throw error;

      alert(`${employee.full_name} foi ${actionPast} com sucesso!`);
      loadEmployees();
    } catch (error: any) {
      console.error('Error toggling employee status:', error);
      alert('Erro ao alterar status: ' + (error.message || 'Erro desconhecido'));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-gray-600">Carregando colaboradores...</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex items-center gap-3 mb-6">
        <Users size={28} className="text-blue-500" />
        <h2 className="text-2xl font-bold text-gray-800">Gerenciar Colaboradores</h2>
      </div>

      {employees.length === 0 ? (
        <p className="text-gray-600">Nenhum colaborador cadastrado.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Setor</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Perfil</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Status</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr
                  key={employee.id}
                  className={`border-b border-gray-100 hover:bg-gray-50 ${
                    !employee.is_active ? 'opacity-60' : ''
                  }`}
                >
                  <td className="py-4 px-4">
                    <div className="font-medium text-gray-900">{employee.full_name}</div>
                  </td>
                  <td className="py-4 px-4 text-gray-600">{employee.position}</td>
                  <td className="py-4 px-4">
                    {employee.email ? (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Mail size={16} />
                        {employee.email}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">Sem acesso</span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        employee.role === 'admin'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {employee.role === 'admin' ? 'Administrador' : 'Operador'}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        employee.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {employee.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setEditingEmployee(employee)}
                        disabled={actionLoading === employee.id}
                        className="flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
                        title="Editar"
                      >
                        <Edit size={16} />
                        Editar
                      </button>
                      {employee.email && employee.auth_user_id && (
                        <button
                          onClick={() => handleResetPassword(employee)}
                          disabled={actionLoading === employee.id || !employee.is_active}
                          className="flex items-center gap-1 px-3 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
                          title="Resetar Senha"
                        >
                          <Lock size={16} />
                          Resetar Senha
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleActive(employee)}
                        disabled={actionLoading === employee.id}
                        className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm ${
                          employee.is_active
                            ? 'bg-red-500 text-white hover:bg-red-600'
                            : 'bg-green-500 text-white hover:bg-green-600'
                        }`}
                        title={employee.is_active ? 'Inativar' : 'Ativar'}
                      >
                        {employee.is_active ? (
                          <>
                            <UserX size={16} />
                            Inativar
                          </>
                        ) : (
                          <>
                            <UserCheck size={16} />
                            Ativar
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingEmployee && (
        <EditEmployeeModal
          employee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSuccess={() => {
            loadEmployees();
            setEditingEmployee(null);
          }}
        />
      )}
    </div>
  );
}
