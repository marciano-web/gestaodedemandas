import { useState } from 'react';
import { Save, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function EmployeeForm({ onSuccess }: { onSuccess: () => void }) {
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');
  const [monthlyCost, setMonthlyCost] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'operator'>('operator');
  const [monthlyHours, setMonthlyHours] = useState<{ [key: number]: string }>({});
  const [loading, setLoading] = useState(false);
  const currentYear = new Date().getFullYear();

  const updateMonthlyHours = (month: number, hours: string) => {
    setMonthlyHours({ ...monthlyHours, [month]: hours });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let authUserId = null;
      let credentials = null;

      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .insert({
          full_name: fullName,
          position,
          monthly_cost: parseFloat(monthlyCost),
          email: email || null,
          role: role,
          auth_user_id: null,
        })
        .select()
        .single();

      if (employeeError) throw employeeError;

      if (email) {
        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token;

        if (!accessToken) {
          throw new Error('Você precisa estar autenticado');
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
            action: 'create',
            email: email,
            fullName: fullName,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Erro ao criar acesso');
        }

        authUserId = result.authUserId;
        credentials = result.credentials;

        await supabase
          .from('employees')
          .update({ auth_user_id: authUserId })
          .eq('id', employee.id);
      }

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

      setFullName('');
      setPosition('');
      setMonthlyCost('');
      setEmail('');
      setRole('operator');
      setMonthlyHours({});

      if (credentials) {
        alert(`Colaborador criado com sucesso!\n\n⚠️ ATENÇÃO: O email não pôde ser enviado.\n\nCREDENCIAIS DE ACESSO:\nEmail: ${credentials.email}\nSenha: ${credentials.password}\n\nAnote essas informações e compartilhe com o colaborador de forma segura!`);
      } else {
        alert('Colaborador criado com sucesso! Um email foi enviado com as credenciais de acesso.');
      }

      onSuccess();
    } catch (error: any) {
      console.error('Error creating employee:', error);
      alert('Erro ao criar colaborador: ' + (error.message || 'Erro desconhecido'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Cadastro de Colaborador</h2>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Nome Completo</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Setor</label>
        <select
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        >
          <option value="">Selecione um setor</option>
          <option value="Técnico">Técnico</option>
          <option value="Qualidade">Qualidade</option>
        </select>
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">Custo Mensal (R$)</label>
        <input
          type="number"
          step="0.01"
          value={monthlyCost}
          onChange={(e) => setMonthlyCost(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Acesso ao Sistema</h3>

        <div className="mb-4">
          <label className="block text-gray-700 font-medium mb-2">E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="email@exemplo.com"
          />
        </div>

        <div className="mb-0">
          <label className="block text-gray-700 font-medium mb-2">Perfil de Acesso</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'admin' | 'operator')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="operator">Operador (Somente Nova Entrega)</option>
            <option value="admin">Administrador (Acesso Total)</option>
          </select>
        </div>

        <p className="text-sm text-gray-600 mt-3">
          Uma senha temporária será gerada automaticamente e enviada por email. Deixe o email em branco se não quiser dar acesso ao sistema.
        </p>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar size={20} className="text-gray-600" />
          <h3 className="text-xl font-semibold text-gray-800">Horas Trabalhadas - {currentYear}</h3>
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

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400 font-medium"
      >
        <Save size={20} />
        {loading ? 'Salvando...' : 'Salvar Colaborador'}
      </button>
    </form>
  );
}
