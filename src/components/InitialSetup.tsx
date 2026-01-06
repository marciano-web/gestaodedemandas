import { useState, useEffect } from 'react';
import { UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateRandomPassword } from '../utils/passwordGenerator';

export function InitialSetup({ onComplete }: { onComplete: () => void }) {
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [credentials, setCredentials] = useState<{email: string, password: string} | null>(null);

  useEffect(() => {
    createInitialAdmin();
  }, []);

  const createInitialAdmin = async () => {
    setLoading(true);

    try {
      const adminEmail = 'marciano.marques@qualificatec.com';
      const temporaryPassword = generateRandomPassword(12);

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: adminEmail,
        password: temporaryPassword,
        options: {
          data: {
            full_name: 'Marciano Marques',
            role: 'admin',
          },
        },
      });

      if (authError) throw authError;

      const { error: employeeError } = await supabase
        .from('employees')
        .insert({
          full_name: 'Marciano Marques',
          position: 'Administrador',
          monthly_cost: 0,
          email: adminEmail,
          role: 'admin',
          auth_user_id: authData.user?.id,
        });

      if (employeeError) throw employeeError;

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-welcome-email`;

      const emailResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: adminEmail,
          password: temporaryPassword,
          fullName: 'Marciano Marques',
          isInitial: true,
          appUrl: window.location.origin,
        }),
      });

      if (!emailResponse.ok) {
        console.error('Failed to send email');
        setCredentials({ email: adminEmail, password: temporaryPassword });
      }

      setEmailSent(true);
    } catch (error: any) {
      console.error('Error creating initial admin:', error);
      alert(error.message || 'Erro ao criar administrador inicial');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Configurando Sistema</h2>
          <p className="text-gray-600">Criando administrador inicial...</p>
        </div>
      </div>
    );
  }

  if (emailSent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full text-center">
          <div className="bg-green-100 rounded-full p-4 w-20 h-20 mx-auto mb-4 flex items-center justify-center">
            <UserPlus size={40} className="text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Sistema Configurado!</h2>

          {credentials ? (
            <div className="text-left mb-6">
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                <p className="text-yellow-800 text-sm mb-2">
                  <strong>Atenção:</strong> O email não pôde ser enviado. Anote suas credenciais abaixo:
                </p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="mb-3">
                  <p className="text-sm text-gray-600 mb-1">Email:</p>
                  <p className="font-mono text-sm bg-white p-2 rounded border border-gray-300 break-all">
                    {credentials.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Senha Temporária:</p>
                  <p className="font-mono text-sm bg-white p-2 rounded border border-gray-300 break-all select-all">
                    {credentials.password}
                  </p>
                </div>
                <p className="text-xs text-gray-500 mt-3 text-center">
                  Copie e guarde essas credenciais em local seguro!
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-600 mb-6">
              Um email foi enviado para <strong>marciano.marques@qualificatec.com</strong> com as credenciais de acesso.
            </p>
          )}

          <button
            onClick={onComplete}
            className="w-full bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 transition-colors font-medium"
          >
            Ir para Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Erro na Configuração</h2>
        <p className="text-gray-600 mb-6">
          Ocorreu um erro ao configurar o sistema. Por favor, tente novamente.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="w-full bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 transition-colors font-medium"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
}
