import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Play, Pause, Square, Clock, AlertCircle } from 'lucide-react';
import { calculateActualHours } from '../utils/scheduleCalculator';

interface DemandStage {
  id: string;
  name: string;
  estimated_hours: number;
  actual_hours: number;
  status: string;
  demand_service_id: string;
  service_name: string;
  demand_name: string;
}

interface TimerSession {
  id: string;
  start_time: string;
  end_time: string | null;
}

interface PomodoroTimerProps {
  employeeId: string;
}

export default function PomodoroTimer({ employeeId }: PomodoroTimerProps) {
  const [myStages, setMyStages] = useState<DemandStage[]>([]);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [currentSession, setCurrentSession] = useState<TimerSession | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadMyStages();
    checkActiveSession();
  }, [employeeId]);

  useEffect(() => {
    if (isRunning && currentSession) {
      intervalRef.current = setInterval(() => {
        const start = new Date(currentSession.start_time).getTime();
        const now = Date.now();
        setElapsedTime(Math.floor((now - start) / 1000));
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, currentSession]);

  async function loadMyStages() {
    try {
      setLoading(true);

      const { data, error: stagesError } = await supabase
        .from('demand_stages')
        .select(`
          id,
          name,
          estimated_hours,
          actual_hours,
          status,
          demand_service_id,
          demand_services (
            service_types (description),
            demands (name)
          )
        `)
        .eq('employee_id', employeeId)
        .in('status', ['pending', 'in_progress'])
        .order('start_date');

      if (stagesError) throw stagesError;

      const stages = (data || []).map((stage: any) => ({
        id: stage.id,
        name: stage.name,
        estimated_hours: stage.estimated_hours,
        actual_hours: stage.actual_hours || 0,
        status: stage.status,
        demand_service_id: stage.demand_service_id,
        service_name: stage.demand_services.service_types.description,
        demand_name: stage.demand_services.demands.name
      }));

      setMyStages(stages);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function checkActiveSession() {
    try {
      const { data, error } = await supabase
        .from('time_tracking')
        .select('*')
        .eq('employee_id', employeeId)
        .is('end_time', null)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setCurrentSession(data);
        setSelectedStage(data.demand_stage_id);
        setIsRunning(true);

        const start = new Date(data.start_time).getTime();
        const now = Date.now();
        setElapsedTime(Math.floor((now - start) / 1000));
      }
    } catch (err: any) {
      console.error('Error checking active session:', err);
    }
  }

  async function startTimer() {
    if (!selectedStage) {
      setError('Selecione uma etapa para iniciar o timer');
      return;
    }

    try {
      setError('');

      const { data, error } = await supabase
        .from('time_tracking')
        .insert({
          demand_stage_id: selectedStage,
          employee_id: employeeId,
          start_time: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSession(data);
      setIsRunning(true);
      setElapsedTime(0);

      await supabase
        .from('demand_stages')
        .update({ status: 'in_progress' })
        .eq('id', selectedStage);

      await loadMyStages();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function pauseTimer() {
    if (!currentSession) return;

    try {
      const endTime = new Date();
      const startTime = new Date(currentSession.start_time);
      const durationMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / 60000);

      const { error } = await supabase
        .from('time_tracking')
        .update({
          end_time: endTime.toISOString(),
          duration_minutes: durationMinutes
        })
        .eq('id', currentSession.id);

      if (error) throw error;

      // Atualizar tempo real da etapa
      const actualHours = await calculateActualHours(selectedStage!);
      await supabase
        .from('demand_stages')
        .update({ actual_hours: actualHours })
        .eq('id', selectedStage);

      setIsRunning(false);
      setCurrentSession(null);
      setElapsedTime(0);

      await loadMyStages();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function stopTimer() {
    await pauseTimer();

    if (selectedStage) {
      const stage = myStages.find(s => s.id === selectedStage);
      if (stage) {
        const shouldComplete = confirm(
          `Deseja marcar a etapa "${stage.name}" como concluída?`
        );

        if (shouldComplete) {
          await supabase
            .from('demand_stages')
            .update({ status: 'completed' })
            .eq('id', selectedStage);

          await loadMyStages();
        }
      }
    }

    setSelectedStage(null);
  }

  function formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function getProgressPercentage(stage: DemandStage): number {
    if (stage.estimated_hours === 0) return 0;
    return Math.min((stage.actual_hours / stage.estimated_hours) * 100, 100);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
        <Clock className="w-6 h-6" />
        Timer Pomodoro
      </h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {/* Timer Display */}
      <div className="text-center mb-8">
        <div className="text-6xl font-mono font-bold text-gray-800 mb-4">
          {formatTime(elapsedTime)}
        </div>

        {selectedStage && (
          <div className="text-gray-600 mb-4">
            {myStages.find(s => s.id === selectedStage)?.name}
          </div>
        )}

        <div className="flex gap-4 justify-center">
          {!isRunning ? (
            <button
              onClick={startTimer}
              disabled={!selectedStage}
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 text-lg"
            >
              <Play className="w-6 h-6" />
              Iniciar
            </button>
          ) : (
            <>
              <button
                onClick={pauseTimer}
                className="px-8 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors flex items-center gap-2 text-lg"
              >
                <Pause className="w-6 h-6" />
                Pausar
              </button>
              <button
                onClick={stopTimer}
                className="px-8 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 text-lg"
              >
                <Square className="w-6 h-6" />
                Parar
              </button>
            </>
          )}
        </div>
      </div>

      {/* My Stages List */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Minhas Etapas</h3>

        {myStages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Nenhuma etapa atribuída a você</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myStages.map((stage) => (
              <div
                key={stage.id}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  selectedStage === stage.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                } ${isRunning && selectedStage !== stage.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => {
                  if (!isRunning) {
                    setSelectedStage(stage.id);
                    setError('');
                  }
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">{stage.name}</div>
                    <div className="text-sm text-gray-600 mt-1">
                      {stage.demand_name} - {stage.service_name}
                    </div>
                  </div>
                  <div
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      stage.status === 'in_progress'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {stage.status === 'in_progress' ? 'Em andamento' : 'Pendente'}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>
                      Tempo: {stage.actual_hours.toFixed(1)}h / {stage.estimated_hours}h
                    </span>
                    <span>{getProgressPercentage(stage).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${getProgressPercentage(stage)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
