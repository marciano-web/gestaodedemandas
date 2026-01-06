import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Play, Pause, Square, Clock, AlertCircle, Coffee } from 'lucide-react';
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

interface PomodoroSettings {
  work_duration: number;
  break_duration: number;
  long_break_duration: number;
  cycles_before_long_break: number;
}

type PomodoroPhase = 'work' | 'break' | 'long_break';

interface PomodoroTimerProps {
  employeeId: string;
}

export default function PomodoroTimer({ employeeId }: PomodoroTimerProps) {
  const [myStages, setMyStages] = useState<DemandStage[]>([]);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSession, setCurrentSession] = useState<TimerSession | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<PomodoroSettings | null>(null);
  const [currentPhase, setCurrentPhase] = useState<PomodoroPhase>('work');
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [phaseTimeRemaining, setPhaseTimeRemaining] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const shouldStopRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window) {
      const currentPermission = Notification.permission;
      setNotificationPermission(currentPermission);

      if (currentPermission === 'default') {
        const permission = await Notification.requestPermission();
        console.log('Permissão de notificação:', permission);
        setNotificationPermission(permission);
      }
    } else {
      console.warn('Este navegador não suporta notificações');
    }
  }, []);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const sendNotification = useCallback((title: string, body: string) => {
    console.log('🔔 Tentando enviar notificação:', title);

    const playAlarmSound = () => {
      try {
        const audioContext = new AudioContext();
        const duration = 0.3;
        const frequency1 = 800;
        const frequency2 = 1000;

        for (let i = 0; i < 3; i++) {
          const startTime = audioContext.currentTime + (i * 0.4);

          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);

          oscillator.frequency.setValueAtTime(frequency1, startTime);
          oscillator.frequency.setValueAtTime(frequency2, startTime + duration / 2);

          gainNode.gain.setValueAtTime(0.3, startTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

          oscillator.start(startTime);
          oscillator.stop(startTime + duration);
        }
      } catch (error) {
        console.error('Erro ao tocar som:', error);
      }
    };

    playAlarmSound();

    if ('Notification' in window) {
      console.log('Status da permissão:', Notification.permission);

      if (Notification.permission === 'granted') {
        try {
          const notification = new Notification(title, {
            body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'pomodoro-timer',
            requireInteraction: true,
            silent: true
          });

          console.log('✅ Notificação criada com sucesso');

          notification.onclick = () => {
            window.focus();
            notification.close();
          };

          setTimeout(() => notification.close(), 30000);
        } catch (error) {
          console.error('Erro ao criar notificação:', error);
        }
      } else if (Notification.permission === 'default') {
        console.log('Solicitando permissão...');
        Notification.requestPermission().then(permission => {
          console.log('Nova permissão:', permission);
          if (permission === 'granted') {
            sendNotification(title, body);
          }
        });
      } else {
        console.warn('Permissão de notificação negada');
      }
    } else {
      console.warn('Notificações não suportadas neste navegador');
    }
  }, []);

  const playBeeps = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const context = audioContextRef.current;
    const beepDuration = 0.15;
    const frequency = 800;
    const gap = 0.2;

    for (let i = 0; i < 3; i++) {
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      const startTime = context.currentTime + (i * (beepDuration + gap));
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + beepDuration);

      oscillator.start(startTime);
      oscillator.stop(startTime + beepDuration);
    }
  }, []);

  const getPhaseDuration = useCallback((): number => {
    if (!settings) return 25 * 60;

    switch (currentPhase) {
      case 'work':
        return settings.work_duration * 60;
      case 'break':
        return settings.break_duration * 60;
      case 'long_break':
        return settings.long_break_duration * 60;
      default:
        return settings.work_duration * 60;
    }
  }, [settings, currentPhase]);

  const handlePhaseComplete = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsRunning(false);
    setIsPaused(true);
    playBeeps();

    const stageName = myStages.find(s => s.id === selectedStage)?.name || 'Etapa atual';

    if (currentPhase === 'work') {
      const newCycles = cyclesCompleted + 1;
      setCyclesCompleted(newCycles);

      if (newCycles >= (settings?.cycles_before_long_break || 4)) {
        setCurrentPhase('long_break');
        setCyclesCompleted(0);
        if (settings) {
          setPhaseTimeRemaining(settings.long_break_duration * 60);
        }
        sendNotification(
          'Hora da Pausa Longa!',
          `Você completou ${newCycles} pomodoros! Clique em RETOMAR para começar a pausa longa de ${settings?.long_break_duration || 15} minutos. Etapa: ${stageName}`
        );
      } else {
        setCurrentPhase('break');
        if (settings) {
          setPhaseTimeRemaining(settings.break_duration * 60);
        }
        sendNotification(
          'Hora da Pausa!',
          `Pomodoro ${newCycles} concluído! Clique em RETOMAR para começar a pausa de ${settings?.break_duration || 5} minutos. Etapa: ${stageName}`
        );
      }
    } else {
      setCurrentPhase('work');
      if (settings) {
        setPhaseTimeRemaining(settings.work_duration * 60);
      }
      sendNotification(
        'Pausa Finalizada!',
        `Clique em RETOMAR para voltar ao trabalho! Foque por ${settings?.work_duration || 25} minutos. Etapa: ${stageName}`
      );
    }
  }, [currentPhase, cyclesCompleted, settings, playBeeps, myStages, selectedStage, sendNotification]);

  useEffect(() => {
    requestNotificationPermission();
    loadSettings();
    loadMyStages();
    checkActiveSession();
  }, [employeeId, requestNotificationPermission]);

  useEffect(() => {
    if (isRunning && !isPaused && currentSession && settings && !shouldStopRef.current) {
      intervalRef.current = setInterval(() => {
        if (shouldStopRef.current) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          return;
        }

        const start = new Date(currentSession.start_time).getTime();
        const now = Date.now();
        const elapsed = Math.floor((now - start) / 1000);
        setElapsedTime(elapsed);

        setPhaseTimeRemaining(prev => {
          if (prev <= 0 || shouldStopRef.current) {
            return 0;
          }

          const newRemaining = prev - 1;
          if (newRemaining === 0) {
            shouldStopRef.current = true;
            handlePhaseComplete();
          }
          return newRemaining;
        });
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
  }, [isRunning, isPaused, currentSession, settings, handlePhaseComplete]);

  async function loadSettings() {
    try {
      const { data, error } = await supabase
        .from('pomodoro_settings')
        .select('*')
        .single();

      if (error) throw error;
      setSettings(data);
      if (data) {
        setPhaseTimeRemaining(data.work_duration * 60);
      }
    } catch (err: any) {
      console.error('Error loading settings:', err);
      setSettings({
        work_duration: 25,
        break_duration: 5,
        long_break_duration: 15,
        cycles_before_long_break: 4
      });
      setPhaseTimeRemaining(25 * 60);
    }
  }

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
      shouldStopRef.current = false;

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
      setIsPaused(false);
      setElapsedTime(0);
      setCurrentPhase('work');
      setCyclesCompleted(0);
      if (settings) {
        setPhaseTimeRemaining(settings.work_duration * 60);
      }

      await supabase
        .from('demand_stages')
        .update({ status: 'in_progress' })
        .eq('id', selectedStage);

      await loadMyStages();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function handlePauseTimer() {
    setIsPaused(true);
  }

  function handleResumeTimer() {
    shouldStopRef.current = false;
    if (!currentSession && selectedStage) {
      startTimer();
    } else {
      setIsRunning(true);
      setIsPaused(false);
    }
  }

  async function pauseAndSaveTimer() {
    if (!currentSession) return;

    try {
      // Parar todos os intervals
      shouldStopRef.current = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (reminderIntervalRef.current) {
        clearInterval(reminderIntervalRef.current);
        reminderIntervalRef.current = null;
      }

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

      const actualHours = await calculateActualHours(selectedStage!);
      await supabase
        .from('demand_stages')
        .update({ actual_hours: actualHours })
        .eq('id', selectedStage);

      setIsRunning(false);
      setIsPaused(false);
      setCurrentSession(null);
      setElapsedTime(0);
      setShowWidget(false);
      shouldStopRef.current = false;

      await loadMyStages();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function stopTimer() {
    await pauseAndSaveTimer();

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

  function getPhaseLabel(): string {
    switch (currentPhase) {
      case 'work':
        return 'Tempo de Trabalho';
      case 'break':
        return 'Pausa Curta';
      case 'long_break':
        return 'Pausa Longa';
      default:
        return 'Tempo de Trabalho';
    }
  }

  function getPhaseColor(): string {
    switch (currentPhase) {
      case 'work':
        return 'text-blue-600';
      case 'break':
        return 'text-green-600';
      case 'long_break':
        return 'text-purple-600';
      default:
        return 'text-blue-600';
    }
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

      {notificationPermission !== 'granted' && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-yellow-800 mb-2">
              {notificationPermission === 'denied'
                ? 'As notificações estão bloqueadas. Você só receberá alertas sonoros.'
                : 'Para receber notificações quando o timer terminar, clique no botão abaixo:'}
            </p>
            {notificationPermission === 'default' && (
              <button
                onClick={requestNotificationPermission}
                className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors text-sm font-medium"
              >
                Ativar Notificações
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {/* Timer Display */}
      <div className="text-center mb-8">
        <div className={`text-xl font-semibold mb-2 ${getPhaseColor()}`}>
          {getPhaseLabel()}
        </div>

        <div className="text-6xl font-mono font-bold text-gray-800 mb-2">
          {formatTime(phaseTimeRemaining)}
        </div>

        <div className="text-sm text-gray-500 mb-4">
          Ciclos completados: {cyclesCompleted} / {settings?.cycles_before_long_break || 4}
        </div>

        {currentPhase !== 'work' && (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg mb-4">
            <Coffee className="w-5 h-5" />
            <span>Aproveite sua pausa!</span>
          </div>
        )}

        {selectedStage && currentPhase === 'work' && (
          <div className="text-gray-600 mb-4">
            {myStages.find(s => s.id === selectedStage)?.name}
          </div>
        )}

        <div className="text-sm text-gray-400 mb-4">
          Tempo total trabalhado: {formatTime(elapsedTime)}
        </div>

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
              {isPaused ? (
                <button
                  onClick={handleResumeTimer}
                  className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 text-lg"
                >
                  <Play className="w-6 h-6" />
                  Continuar
                </button>
              ) : (
                <button
                  onClick={handlePauseTimer}
                  className="px-8 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors flex items-center gap-2 text-lg"
                >
                  <Pause className="w-6 h-6" />
                  Pausar
                </button>
              )}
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
