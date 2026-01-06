import { useState, useEffect } from 'react';
import { LayoutDashboard, Briefcase, Users, Package, List, LogOut } from 'lucide-react';
import { ServiceTypeForm } from './components/ServiceTypeForm';
import { ServiceList } from './components/ServiceList';
import { EmployeeForm } from './components/EmployeeForm';
import { EmployeeList } from './components/EmployeeList';
import { DeliveryForm } from './components/DeliveryForm';
import { DeliveryList } from './components/DeliveryList';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { InitialSetup } from './components/InitialSetup';
import { ChangePassword } from './components/ChangePassword';
import { supabase } from './lib/supabase';

type Tab = 'dashboard' | 'services' | 'service-list' | 'employees' | 'employee-list' | 'deliveries' | 'delivery-list';

type UserRole = 'admin' | 'operator' | null;

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [userName, setUserName] = useState('');
  const [employeeId, setEmployeeId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [needsPasswordChange, setNeedsPasswordChange] = useState(false);

  useEffect(() => {
    checkAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setIsAuthenticated(true);
        loadUserData(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        setIsAuthenticated(false);
        setUserRole(null);
        setUserName('');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        setIsAuthenticated(true);
        await loadUserData(session.user.id);
      } else {
        const { data: employees } = await supabase
          .from('employees')
          .select('id')
          .limit(1);

        if (!employees || employees.length === 0) {
          setNeedsInitialSetup(true);
        }
      }
    } catch (error) {
      console.error('Error checking auth:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async (userId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const needsChange = user?.user_metadata?.needs_password_change === true;

      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, role')
        .eq('auth_user_id', userId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setEmployeeId(data.id);
        setUserRole(data.role as UserRole);
        setUserName(data.full_name);
        setNeedsPasswordChange(needsChange);

        if (data.role === 'operator' && !needsChange) {
          setActiveTab('deliveries');
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };

  const handleInitialSetupComplete = () => {
    setNeedsInitialSetup(false);
  };

  const handlePasswordChangeComplete = () => {
    setNeedsPasswordChange(false);
    window.location.reload();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setUserRole(null);
    setUserName('');
    setActiveTab('dashboard');
  };

  const handleSuccess = () => {
    setRefreshKey(prev => prev + 1);
    if (activeTab !== 'dashboard' && userRole === 'admin') {
      setTimeout(() => setActiveTab('dashboard'), 500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (needsInitialSetup) {
    return <InitialSetup onComplete={handleInitialSetupComplete} />;
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (needsPasswordChange) {
    return <ChangePassword userName={userName} onComplete={handlePasswordChangeComplete} />;
  }

  const isAdmin = userRole === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Sistema de Gestão de Serviços</h1>
              <p className="text-gray-600 mt-1">
                {isAdmin ? 'Controle completo de colaboradores, serviços e entregas' : 'Registro de entregas'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">Bem-vindo(a),</p>
                <p className="font-semibold text-gray-800">{userName}</p>
                <p className="text-xs text-gray-500">{isAdmin ? 'Administrador' : 'Operador'}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                title="Sair"
              >
                <LogOut size={18} />
                Sair
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isAdmin ? (
          <>
            <nav className="bg-white rounded-lg shadow-sm p-2 mb-8 flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <LayoutDashboard size={20} />
                Dashboard
              </button>

              <button
                onClick={() => setActiveTab('services')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'services'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Briefcase size={20} />
                Novo Serviço
              </button>

              <button
                onClick={() => setActiveTab('service-list')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'service-list'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Briefcase size={20} />
                Gerenciar Serviços
              </button>

              <button
                onClick={() => setActiveTab('employees')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'employees'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Users size={20} />
                Novo Colaborador
              </button>

              <button
                onClick={() => setActiveTab('employee-list')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'employee-list'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Users size={20} />
                Gerenciar Colaboradores
              </button>

              <button
                onClick={() => setActiveTab('deliveries')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'deliveries'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Package size={20} />
                Nova Entrega
              </button>

              <button
                onClick={() => setActiveTab('delivery-list')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'delivery-list'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <List size={20} />
                Listar Entregas
              </button>
            </nav>

            <main>
              {activeTab === 'dashboard' && <Dashboard key={refreshKey} />}
              {activeTab === 'services' && <ServiceTypeForm onSuccess={handleSuccess} />}
              {activeTab === 'service-list' && <ServiceList />}
              {activeTab === 'employees' && <EmployeeForm onSuccess={handleSuccess} />}
              {activeTab === 'employee-list' && <EmployeeList />}
              {activeTab === 'deliveries' && <DeliveryForm onSuccess={handleSuccess} />}
              {activeTab === 'delivery-list' && <DeliveryList onUpdate={handleSuccess} />}
            </main>
          </>
        ) : (
          <>
            <nav className="bg-white rounded-lg shadow-sm p-2 mb-8 flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('deliveries')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'deliveries'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Package size={20} />
                Nova Entrega
              </button>

              <button
                onClick={() => setActiveTab('delivery-list')}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  activeTab === 'delivery-list'
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <List size={20} />
                Listar Entregas
              </button>
            </nav>

            <main>
              {activeTab === 'deliveries' && <DeliveryForm onSuccess={handleSuccess} />}
              {activeTab === 'delivery-list' && <DeliveryList onUpdate={handleSuccess} />}
            </main>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
