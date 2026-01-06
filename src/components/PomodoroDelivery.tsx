import { useState, useEffect, useRef, useCallback } from 'react';
import { Save, Play, Pause, Clock, Coffee, CheckCircle, Plus, Trash2, List, RefreshCw } from 'lucide-react';
import { supabase, ServiceStage, Employee } from '../lib/supabase';

const AUTO_SAVE_INTERVAL = 10000;

interface PomodoroSettings {
  work_duration: number;
  break_duration: number;
  long_break_duration: number;
  cycles_before_long_break: number;
}

type PomodoroPhase = 'work' | 'shortBreak' | 'longBreak' | 'idle';

interface StageTask {
  id: string;
  dbId?: string;
  serviceStageId: string;
  serviceStageName: string;
  serviceTypeDescription: string;
  employeeId: string;
  employeeName: string;
  totalSeconds: number;
  isCompleted: boolean;
  currentPhase: PomodoroPhase;
  pomodorosCompleted: number;
  timerSeconds: number;
  isRunning: boolean;
  taskOrder?: number;
  startTimestamp?: number;
  lastUpdateTimestamp?: number;
}

interface SavedSession {
  id: string;
  budget_number: string;
  client: string;
  delivery_date: string;
  observations: string | null;
  status: string;
  created_at: string;
  tasks: any[];
}

export function PomodoroDelivery({ onSuccess }: { onSuccess: () => void }) {
  const [step, setStep] = useState<'select' | 'setup' | 'working' | 'finalizing'>('select');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [serviceStages, setServiceStages] = useState<(ServiceStage & { service_type_description: string })[]>([]);
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);

  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [currentEmployeeId, setCurrentEmployeeId] = useState<string | null>(null);
  const [budgetNumber, setBudgetNumber] = useState('');
  const [client, setClient] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [observations, setObservations] = useState('');
  const [qualityDelivered, setQualityDelivered] = useState(true);
  const [deliveredOnTime, setDeliveredOnTime] = useState(true);

  const [tasks, setTasks] = useState<StageTask[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [settings, setSettings] = useState<PomodoroSettings | null>(null);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  const alarmIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }, []);

  const playAlarmSound = useCallback(() => {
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
  }, []);

  const stopAlarm = useCallback(() => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
  }, []);

  const startPersistentAlarm = useCallback(() => {
    stopAlarm();
    playAlarmSound();
    alarmIntervalRef.current = setInterval(() => {
      playAlarmSound();
    }, 5000);
  }, [playAlarmSound, stopAlarm]);

  const sendNotification = useCallback((title: string, body: string) => {
    console.log('🔔 Enviando notificação:', title, body);

    startPersistentAlarm();

    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: 'pomodoro-timer',
          requireInteraction: true,
          silent: true
        });

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        setTimeout(() => notification.close(), 15000);
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            sendNotification(title, body);
          }
        });
      }
    }
  }, [startPersistentAlarm]);

  useEffect(() => {
    requestNotificationPermission();
    loadEmployees();
    loadServiceStages();
    loadCurrentEmployee();
    loadSavedSessions();
    loadSettings();
    const today = new Date().toISOString().split('T')[0];
    setDeliveryDate(today);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (autoSaveRef.current) clearInterval(autoSaveRef.current);
      if (alarmIntervalRef.current) clearInterval(alarmIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeTaskId) {
      startInterval();
    } else {
      stopInterval();
    }
  }, [activeTaskId]);

  useEffect(() => {
    if (step === 'working' && currentSessionId) {
      startAutoSave();
    } else {
      stopAutoSave();
    }
  }, [step, currentSessionId]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && activeTaskId) {
        const now = Date.now();
        setTasks(prevTasks =>
          prevTasks.map(task => {
            if (task.id === activeTaskId && task.isRunning && task.lastUpdateTimestamp) {
              const elapsedSeconds = Math.floor((now - task.lastUpdateTimestamp) / 1000);
              const newTimerSeconds = Math.max(0, task.timerSeconds - elapsedSeconds);
              const secondsToAdd = task.currentPhase === 'work' ? elapsedSeconds : 0;

              return {
                ...task,
                timerSeconds: newTimerSeconds,
                totalSeconds: task.totalSeconds + secondsToAdd,
                lastUpdateTimestamp: now,
              };
            }
            return task;
          })
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [activeTaskId]);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('pomodoro_settings')
        .select('*')
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (err: any) {
      console.error('Error loading settings:', err);
      setSettings({
        work_duration: 25,
        break_duration: 5,
        long_break_duration: 15,
        cycles_before_long_break: 4
      });
    }
  };

  const loadCurrentEmployee = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('employees')
        .select('id')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      if (data) {
        setCurrentEmployeeId(data.id);
      }
    }
  };

  const loadEmployees = async () => {
    const { data } = await supabase
      .from('employees')
      .select('*')
      .eq('is_active', true)
      .order('full_name');
    setEmployees(data || []);
  };

  const loadServiceStages = async () => {
    const { data } = await supabase
      .from('service_stages')
      .select(`
        *,
        service_types!inner (description)
      `)
      .order('service_type_id');

    const formattedData = data?.map(stage => ({
      ...stage,
      service_type_description: (stage.service_types as any).description
    })) || [];

    setServiceStages(formattedData);
  };

  const loadSavedSessions = async () => {
    const { data } = await supabase
      .from('pomodoro_sessions')
      .select(`
        *,
        pomodoro_tasks (*)
      `)
      .eq('status', 'in_progress')
      .order('created_at', { ascending: false });

    const sessions = data?.map(session => ({
      ...session,
      tasks: (session as any).pomodoro_tasks || []
    })) || [];

    setSavedSessions(sessions);
  };

  const saveSession = async () => {
    try {
      if (!currentSessionId) {
        const { data: newSession, error: sessionError } = await supabase
          .from('pomodoro_sessions')
          .insert({
            budget_number: budgetNumber,
            client: client,
            delivery_date: deliveryDate,
            observations: observations,
            status: 'in_progress',
            created_by: currentEmployeeId,
          })
          .select()
          .single();

        if (sessionError) throw sessionError;
        setCurrentSessionId(newSession.id);

        const tasksToInsert = tasks.map((task, index) => ({
          session_id: newSession.id,
          service_stage_id: task.serviceStageId,
          employee_id: task.employeeId,
          total_seconds: task.totalSeconds,
          pomodoros_completed: task.pomodorosCompleted,
          is_completed: task.isCompleted,
          task_order: index,
        }));

        const { data: insertedTasks, error: tasksError } = await supabase
          .from('pomodoro_tasks')
          .insert(tasksToInsert)
          .select();

        if (tasksError) throw tasksError;

        setTasks(tasks.map((task, index) => ({
          ...task,
          dbId: insertedTasks[index].id,
        })));
      } else {
        await supabase
          .from('pomodoro_sessions')
          .update({
            observations: observations,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentSessionId);

        for (const task of tasks) {
          if (task.dbId) {
            await supabase
              .from('pomodoro_tasks')
              .update({
                total_seconds: task.totalSeconds,
                pomodoros_completed: task.pomodorosCompleted,
                is_completed: task.isCompleted,
                updated_at: new Date().toISOString(),
              })
              .eq('id', task.dbId);
          }
        }
      }
    } catch (error) {
      console.error('Error saving session:', error);
    }
  };

  const loadSession = async (sessionId: string) => {
    try {
      const { data: session } = await supabase
        .from('pomodoro_sessions')
        .select(`
          *,
          pomodoro_tasks (
            *,
            service_stages (
              *,
              service_types (description)
            ),
            employees (full_name)
          )
        `)
        .eq('id', sessionId)
        .single();

      if (session) {
        setBudgetNumber(session.budget_number);
        setClient(session.client);
        setDeliveryDate(session.delivery_date);
        setObservations(session.observations || '');
        setCurrentSessionId(session.id);

        const loadedTasks: StageTask[] = (session as any).pomodoro_tasks
          .sort((a: any, b: any) => a.task_order - b.task_order)
          .map((task: any) => ({
            id: crypto.randomUUID(),
            dbId: task.id,
            serviceStageId: task.service_stage_id,
            serviceStageName: task.service_stages.name,
            serviceTypeDescription: task.service_stages.service_types.description,
            employeeId: task.employee_id,
            employeeName: task.employees.full_name,
            totalSeconds: task.total_seconds,
            isCompleted: task.is_completed,
            currentPhase: 'idle' as PomodoroPhase,
            pomodorosCompleted: task.pomodoros_completed,
            timerSeconds: (settings?.work_duration || 25) * 60,
            isRunning: false,
            taskOrder: task.task_order,
          }));

        setTasks(loadedTasks);
        setStep('working');
      }
    } catch (error) {
      console.error('Error loading session:', error);
      alert('Erro ao carregar sessão');
    }
  };

  const startAutoSave = () => {
    stopAutoSave();
    autoSaveRef.current = setInterval(() => {
      saveSession();
    }, AUTO_SAVE_INTERVAL);
  };

  const stopAutoSave = () => {
    if (autoSaveRef.current) {
      clearInterval(autoSaveRef.current);
      autoSaveRef.current = null;
    }
  };

  const deleteSession = async (sessionId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta sessão?')) return;

    try {
      await supabase
        .from('pomodoro_sessions')
        .delete()
        .eq('id', sessionId);

      await loadSavedSessions();
      alert('Sessão excluída com sucesso!');
    } catch (error) {
      console.error('Error deleting session:', error);
      alert('Erro ao excluir sessão');
    }
  };

  const addTask = () => {
    const newTask: StageTask = {
      id: crypto.randomUUID(),
      serviceStageId: '',
      serviceStageName: '',
      serviceTypeDescription: '',
      employeeId: '',
      employeeName: '',
      totalSeconds: 0,
      isCompleted: false,
      currentPhase: 'idle',
      pomodorosCompleted: 0,
      timerSeconds: (settings?.work_duration || 25) * 60,
      isRunning: false,
    };
    setTasks([...tasks, newTask]);
  };

  const removeTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const updateTask = (taskId: string, updates: Partial<StageTask>) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, ...updates } : t));
  };

  const handleStageChange = (taskId: string, stageId: string) => {
    const stage = serviceStages.find(s => s.id === stageId);
    if (stage) {
      updateTask(taskId, {
        serviceStageId: stageId,
        serviceStageName: stage.name,
        serviceTypeDescription: stage.service_type_description,
      });
    }
  };

  const handleEmployeeChange = (taskId: string, empId: string) => {
    const employee = employees.find(e => e.id === empId);
    if (employee) {
      updateTask(taskId, {
        employeeId: empId,
        employeeName: employee.full_name,
      });
    }
  };

  const startInterval = () => {
    stopInterval();
    intervalRef.current = setInterval(() => {
      const now = Date.now();

      setTasks(prevTasks => {
        const updatedTasks = prevTasks.map(task => {
          if (task.id !== activeTaskId || !task.isRunning) return task;

          if (!task.lastUpdateTimestamp || !task.startTimestamp) {
            return {
              ...task,
              startTimestamp: now,
              lastUpdateTimestamp: now,
            };
          }

          const elapsedSeconds = Math.floor((now - task.lastUpdateTimestamp) / 1000);

          if (elapsedSeconds < 1) return task;

          const newTimerSeconds = Math.max(0, task.timerSeconds - elapsedSeconds);
          const secondsToAdd = task.currentPhase === 'work' ? elapsedSeconds : 0;
          const newTotalSeconds = task.totalSeconds + secondsToAdd;

          if (newTimerSeconds <= 0) {
            playNotificationSound();

            const workDuration = (settings?.work_duration || 25) * 60;
            const breakDuration = (settings?.break_duration || 5) * 60;
            const longBreakDuration = (settings?.long_break_duration || 15) * 60;
            const cyclesBeforeLongBreak = settings?.cycles_before_long_break || 4;

            if (task.currentPhase === 'work') {
              const newPomodorosCompleted = task.pomodorosCompleted + 1;
              const isLongBreak = newPomodorosCompleted % cyclesBeforeLongBreak === 0;

              sendNotification(
                isLongBreak ? '⏸️ Hora da Pausa Longa!' : '☕ Hora da Pausa!',
                isLongBreak
                  ? `Você completou ${newPomodorosCompleted} pomodoros! Clique em RETOMAR para começar a pausa longa de ${settings?.long_break_duration || 15} minutos. Etapa: ${task.serviceStageName}`
                  : `Pomodoro ${newPomodorosCompleted} concluído! Clique em RETOMAR para começar a pausa de ${settings?.break_duration || 5} minutos. Etapa: ${task.serviceStageName}`
              );

              return {
                ...task,
                pomodorosCompleted: newPomodorosCompleted,
                currentPhase: isLongBreak ? 'longBreak' : 'shortBreak',
                timerSeconds: isLongBreak ? longBreakDuration : breakDuration,
                totalSeconds: newTotalSeconds,
                isRunning: false,
                startTimestamp: undefined,
                lastUpdateTimestamp: undefined,
              };
            } else {
              sendNotification(
                '🎯 Pausa Finalizada!',
                `Clique em RETOMAR para voltar ao trabalho! Foque por ${settings?.work_duration || 25} minutos. Etapa: ${task.serviceStageName}`
              );

              return {
                ...task,
                currentPhase: 'work',
                timerSeconds: workDuration,
                totalSeconds: newTotalSeconds,
                isRunning: false,
                startTimestamp: undefined,
                lastUpdateTimestamp: undefined,
              };
            }
          }

          return {
            ...task,
            timerSeconds: newTimerSeconds,
            totalSeconds: newTotalSeconds,
            lastUpdateTimestamp: now,
          };
        });

        return updatedTasks;
      });
    }, 100);
  };

  const stopInterval = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const playNotificationSound = () => {
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBCl+zPDTgzgHGGS56+GdTQ0PVKzn77BhGAg+ltryxX0pBSh6yO/aizsIGGO0696bUQ0OTqrm7q5kGQlBmNrxwn4pBSh6x+/ZjTwIF2Gz692bUg0OTanm7q1jGQlAmNnx');
      audio.play().catch(() => {});
    } catch (e) {}
  };

  const startTask = (taskId: string) => {
    stopAlarm();
    if (activeTaskId && activeTaskId !== taskId) {
      updateTask(activeTaskId, {
        isRunning: false,
        startTimestamp: undefined,
        lastUpdateTimestamp: undefined,
      });
    }
    const task = tasks.find(t => t.id === taskId);
    const phase = task?.currentPhase === 'idle' ? 'work' : task?.currentPhase || 'work';
    const now = Date.now();
    updateTask(taskId, {
      isRunning: true,
      currentPhase: phase,
      startTimestamp: now,
      lastUpdateTimestamp: now,
    });
    setActiveTaskId(taskId);
  };

  const pauseTask = (taskId: string) => {
    stopAlarm();
    updateTask(taskId, {
      isRunning: false,
      startTimestamp: undefined,
      lastUpdateTimestamp: undefined,
    });
    setActiveTaskId(null);
    saveSession();
  };

  const resumeTask = (taskId: string) => {
    stopAlarm();
    if (activeTaskId && activeTaskId !== taskId) {
      updateTask(activeTaskId, {
        isRunning: false,
        startTimestamp: undefined,
        lastUpdateTimestamp: undefined,
      });
    }
    const now = Date.now();
    updateTask(taskId, {
      isRunning: true,
      startTimestamp: now,
      lastUpdateTimestamp: now,
    });
    setActiveTaskId(taskId);
  };

  const stopTask = () => {
    if (activeTaskId) {
      pauseTask(activeTaskId);
    }
  };

  const completeTask = (taskId: string) => {
    updateTask(taskId, {
      isCompleted: true,
      isRunning: false,
      startTimestamp: undefined,
      lastUpdateTimestamp: undefined,
    });
    if (activeTaskId === taskId) {
      setActiveTaskId(null);
    }
    saveSession();
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTotalTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  };

  const canStartWorking = () => {
    return budgetNumber && client && tasks.length > 0 &&
           tasks.every(t => t.serviceStageId && t.employeeId);
  };

  const startWorking = async () => {
    if (canStartWorking()) {
      await saveSession();
      setStep('working');
    }
  };

  const finalize = () => {
    stopAlarm();
    if (activeTaskId) {
      updateTask(activeTaskId, {
        isRunning: false,
        startTimestamp: undefined,
        lastUpdateTimestamp: undefined,
      });
      setActiveTaskId(null);
    }
    setStep('finalizing');
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const finalDeliveryDate = new Date().toISOString().split('T')[0];

      const deliveriesToInsert = tasks.map(task => ({
        employee_id: task.employeeId,
        service_stage_id: task.serviceStageId,
        delivery_date: finalDeliveryDate,
        hours_spent: parseFloat((task.totalSeconds / 3600).toFixed(2)),
        quality_delivered: qualityDelivered,
        delivered_on_time: deliveredOnTime,
        budget_number: budgetNumber || null,
        client: client || null,
        observations: observations || null,
      }));

      const { error } = await supabase
        .from('deliveries')
        .insert(deliveriesToInsert);

      if (error) throw error;

      if (currentSessionId) {
        await supabase
          .from('pomodoro_sessions')
          .update({ status: 'completed' })
          .eq('id', currentSessionId);
      }

      alert('Entregas registradas com sucesso!');
      onSuccess();
    } catch (error: any) {
      console.error('Error saving deliveries:', error);
      alert('Erro ao salvar entregas: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const getPhaseLabel = (phase: PomodoroPhase): string => {
    switch (phase) {
      case 'work': return 'Trabalhando';
      case 'shortBreak': return 'Intervalo Curto';
      case 'longBreak': return 'Intervalo Longo';
      default: return 'Aguardando';
    }
  };

  const getPhaseColor = (phase: PomodoroPhase): string => {
    switch (phase) {
      case 'work': return 'bg-red-500';
      case 'shortBreak': return 'bg-green-500';
      case 'longBreak': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  const activeTask = tasks.find(t => t.id === activeTaskId);

  if (step === 'select') {
    return (
      <>
        <div className="bg-white p-6 rounded-lg shadow-md max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
          <Clock size={28} />
          Pomodoro - Escolha uma opção
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => setStep('setup')}
            className="p-6 border-2 border-blue-300 rounded-lg hover:bg-blue-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3 mb-2">
              <Plus size={24} className="text-blue-600" />
              <h3 className="text-xl font-semibold text-gray-800">Nova Sessão</h3>
            </div>
            <p className="text-gray-600">Iniciar uma nova entrega com timer Pomodoro</p>
          </button>

          <button
            onClick={() => loadSavedSessions()}
            className="p-6 border-2 border-green-300 rounded-lg hover:bg-green-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3 mb-2">
              <List size={24} className="text-green-600" />
              <h3 className="text-xl font-semibold text-gray-800">Sessões Salvas</h3>
            </div>
            <p className="text-gray-600">Retomar uma sessão em andamento ({savedSessions.length})</p>
          </button>
        </div>

        {savedSessions.length > 0 && (
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Sessões em Andamento</h3>
            <div className="space-y-3">
              {savedSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800">{session.client}</h4>
                    <p className="text-sm text-gray-600">
                      Orçamento: {session.budget_number} | {session.tasks.length} etapas
                    </p>
                    <p className="text-xs text-gray-500">
                      Criado em: {new Date(session.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadSession(session.id)}
                      className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                    >
                      <RefreshCw size={18} />
                      Retomar
                    </button>
                    <button
                      onClick={() => deleteSession(session.id)}
                      className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </>
    );
  }

  if (step === 'setup') {
    return (
      <>
        <div className="bg-white p-6 rounded-lg shadow-md max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
          <Clock size={28} />
          Pomodoro - Configuração da Entrega
        </h2>

        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">Número do Orçamento *</label>
              <input
                type="text"
                value={budgetNumber}
                onChange={(e) => setBudgetNumber(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ex: 2024-001"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">Cliente *</label>
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nome do cliente"
                required
              />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Etapas de Serviço</h3>
            <button
              type="button"
              onClick={addTask}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Plus size={20} />
              Adicionar Etapa
            </button>
          </div>

          <div className="space-y-4">
            {tasks.map((task, index) => (
              <div key={task.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-700">Etapa {index + 1}</h4>
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    className="text-red-500 hover:text-red-700 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-600 text-sm mb-1">Serviço / Etapa *</label>
                    <select
                      value={task.serviceStageId}
                      onChange={(e) => handleStageChange(task.id, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      required
                    >
                      <option value="">Selecione...</option>
                      {serviceStages.map((stage) => (
                        <option key={stage.id} value={stage.id}>
                          {stage.service_type_description} - {stage.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-600 text-sm mb-1">Responsável *</label>
                    <select
                      value={task.employeeId}
                      onChange={(e) => handleEmployeeChange(task.id, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      required
                    >
                      <option value="">Selecione...</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            {tasks.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Clock size={48} className="mx-auto mb-2 opacity-50" />
                <p>Nenhuma etapa adicionada. Clique em "Adicionar Etapa" para começar.</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={() => setStep('select')}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={startWorking}
            disabled={!canStartWorking()}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400 font-medium"
          >
            <Play size={20} />
            Iniciar Trabalho
          </button>
        </div>
        </div>
      </>
    );
  }

  if (step === 'working') {
    return (
      <>
        <div className="bg-white p-6 rounded-lg shadow-md max-w-4xl mx-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Clock size={28} />
              Pomodoro - Trabalhando
            </h2>
            <div className="mt-2 text-sm text-gray-600">
              <p><strong>Orçamento:</strong> {budgetNumber} | <strong>Cliente:</strong> {client}</p>
              <p className="text-xs text-green-600 mt-1">Progresso salvo automaticamente</p>
            </div>
          </div>

          <div className="space-y-4">
            {tasks.map((task, index) => (
              <div
                key={task.id}
                className={`p-4 rounded-lg border-2 ${
                  task.isCompleted
                    ? 'bg-green-50 border-green-300'
                    : task.isRunning
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Etapa {index + 1}: {task.serviceStageName}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {task.serviceTypeDescription} - {task.employeeName}
                    </p>
                  </div>
                  {task.isCompleted && (
                    <CheckCircle size={24} className="text-green-600" />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  <div className="bg-white p-3 rounded border">
                    <p className="text-xs text-gray-600 mb-1">Fase Atual</p>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${getPhaseColor(task.currentPhase)}`}></div>
                      <p className="font-semibold text-sm">{getPhaseLabel(task.currentPhase)}</p>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded border">
                    <p className="text-xs text-gray-600 mb-1">Timer</p>
                    <p className="font-bold text-xl">{formatTime(task.timerSeconds)}</p>
                  </div>

                  <div className="bg-white p-3 rounded border">
                    <p className="text-xs text-gray-600 mb-1">Tempo Total</p>
                    <p className="font-semibold">{formatTotalTime(task.totalSeconds)}</p>
                    <p className="text-xs text-gray-500">{task.pomodorosCompleted} pomodoros</p>
                  </div>
                </div>

                {!task.isCompleted && (
                  <div className="flex gap-2">
                    {!task.isRunning ? (
                      <button
                        onClick={() => startTask(task.id)}
                        disabled={activeTaskId !== null && activeTaskId !== task.id}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-400"
                      >
                        <Play size={18} />
                        {task.currentPhase === 'idle' ? 'Iniciar' : 'Retomar'}
                      </button>
                    ) : (
                      <button
                        onClick={() => pauseTask(task.id)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                      >
                        <Pause size={18} />
                        Pausar
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={async () => {
                stopAlarm();
                if (activeTaskId) {
                  updateTask(activeTaskId, {
                    isRunning: false,
                    startTimestamp: undefined,
                    lastUpdateTimestamp: undefined,
                  });
                  setActiveTaskId(null);
                }
                await saveSession();
                await loadSavedSessions();
                setStep('select');
              }}
              className="flex-1 px-6 py-3 border-2 border-blue-500 text-blue-700 rounded-lg hover:bg-blue-50 font-medium transition-colors"
            >
              Salvar e Pausar
            </button>
            <button
              onClick={finalize}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium transition-colors"
            >
              <Save size={20} />
              Finalizar Entrega
            </button>
          </div>
        </div>
      </>
    );
  }

  if (step === 'finalizing') {
    return (
      <>
        <form onSubmit={handleFinalSubmit} className="bg-white p-6 rounded-lg shadow-md max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
          <CheckCircle size={28} />
          Finalizar Entrega
        </h2>

        <div className="mb-6 bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700 mb-2">Resumo</h3>
          <p className="text-sm text-gray-600">
            <strong>Orçamento:</strong> {budgetNumber}<br />
            <strong>Cliente:</strong> {client}<br />
            <strong>Data:</strong> {new Date(deliveryDate + 'T00:00:00').toLocaleDateString('pt-BR')}<br />
            <strong>Etapas concluídas:</strong> {tasks.length}
          </p>

          <div className="mt-3 space-y-1">
            {tasks.map((task, index) => (
              <div key={task.id} className="text-sm text-gray-600 flex justify-between">
                <span>• {task.serviceStageName} - {task.employeeName}</span>
                <span className="font-semibold">{formatTotalTime(task.totalSeconds)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-gray-700 font-medium mb-2">Observações</label>
            <textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Observações sobre a entrega..."
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={qualityDelivered}
                onChange={(e) => setQualityDelivered(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-700 font-medium">Entregue com Qualidade</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={deliveredOnTime}
                onChange={(e) => setDeliveredOnTime(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-700 font-medium">Entregue no Prazo</span>
            </label>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={() => setStep('working')}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
          >
            Voltar
          </button>
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium transition-colors"
          >
            <Save size={20} />
            Salvar Entregas
          </button>
        </div>
        </form>
      </>
    );
  }

  return null;
}
