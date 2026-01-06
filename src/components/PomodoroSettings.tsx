import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Settings, Save, AlertCircle } from 'lucide-react';

interface PomodoroSettingsData {
  id: string;
  work_duration: number;
  break_duration: number;
  long_break_duration: number;
  cycles_before_long_break: number;
}

export default function PomodoroSettings() {
  const [settings, setSettings] = useState<PomodoroSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('pomodoro_settings')
        .select('*')
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!settings) return;

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('auth_user_id', user.id)
        .single();

      const { error } = await supabase
        .from('pomodoro_settings')
        .update({
          work_duration: settings.work_duration,
          break_duration: settings.break_duration,
          long_break_duration: settings.long_break_duration,
          cycles_before_long_break: settings.cycles_before_long_break,
          updated_by: employee?.id
        })
        .eq('id', settings.id);

      if (error) throw error;

      setSuccess('Configurações salvas com sucesso!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
        <Settings className="w-6 h-6" />
        Configurações do Pomodoro
      </h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <span className="text-green-700">{success}</span>
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duração do Trabalho (minutos)
          </label>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.work_duration}
            onChange={(e) => setSettings({ ...settings, work_duration: parseInt(e.target.value) || 25 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="mt-1 text-sm text-gray-500">Tempo de foco em uma tarefa</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duração da Pausa Curta (minutos)
          </label>
          <input
            type="number"
            min="1"
            max="30"
            value={settings.break_duration}
            onChange={(e) => setSettings({ ...settings, break_duration: parseInt(e.target.value) || 5 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="mt-1 text-sm text-gray-500">Pausa após cada ciclo de trabalho</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duração da Pausa Longa (minutos)
          </label>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.long_break_duration}
            onChange={(e) => setSettings({ ...settings, long_break_duration: parseInt(e.target.value) || 15 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="mt-1 text-sm text-gray-500">Pausa após completar todos os ciclos</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ciclos antes da Pausa Longa
          </label>
          <input
            type="number"
            min="1"
            max="10"
            value={settings.cycles_before_long_break}
            onChange={(e) => setSettings({ ...settings, cycles_before_long_break: parseInt(e.target.value) || 4 })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="mt-1 text-sm text-gray-500">Quantos pomodoros antes de uma pausa longa</p>
        </div>

        <div className="pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">Como funciona?</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• O timer seguirá estas configurações para todos os usuários</li>
            <li>• Três bipes serão tocados ao iniciar pausas e ao retomar o trabalho</li>
            <li>• Configure os tempos de acordo com a produtividade da equipe</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
