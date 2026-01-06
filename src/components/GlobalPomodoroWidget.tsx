import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

interface PomodoroSettings {
  work_duration: number;
  break_duration: number;
  long_break_duration: number;
  cycles_before_long_break: number;
}

export default function GlobalPomodoroWidget() {
  const [currentPhase, setCurrentPhase] = useState<'work' | 'break' | 'long_break'>('work');
  const [timeRemaining, setTimeRemaining] = useState(25 * 60);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [stageName, setStageName] = useState<string>('');
  const [activeTaskDbId, setActiveTaskDbId] = useState<string | null>(null);
  const [hasActiveSession, setHasActiveSession] = useState(false);
  const [settings, setSettings] = useState<PomodoroSettings>({
    work_duration: 25,
    break_duration: 5,
    long_break_duration: 15,
    cycles_before_long_break: 4
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    requestNotificationPermission();
    loadSettings();
    loadActiveSession();

    const channel = supabase
      .channel('pomodoro-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pomodoro_tasks'
        },
        () => {
          loadActiveSession();
        }
      )
      .subscribe();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      channel.unsubscribe();
    };
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const sendNotification = (title: string, body: string) => {
    console.log('🔔 Enviando notificação:', title, body);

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
  };

  useEffect(() => {
    if (isRunning) {
      startInterval();
    } else {
      stopInterval();
    }
  }, [isRunning]);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('pomodoro_settings')
        .select('*')
        .single();

      if (error) throw error;
      if (data) {
        setSettings(data);
      }
    } catch (err: any) {
      console.error('Error loading settings:', err);
    }
  };

  const loadActiveSession = async () => {
    try {
      const { data: sessions } = await supabase
        .from('pomodoro_sessions')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);

      if (!sessions || sessions.length === 0) {
        setHasActiveSession(false);
        return;
      }

      const session = sessions[0];
      const { data: tasks } = await supabase
        .from('pomodoro_tasks')
        .select(`
          *,
          service_stages!inner(name),
          employees!inner(full_name)
        `)
        .eq('session_id', session.id)
        .eq('is_running', true)
        .maybeSingle();

      if (tasks) {
        setActiveTaskDbId(tasks.id);
        setHasActiveSession(true);
        setIsRunning(tasks.is_running);
        setTimeRemaining(tasks.timer_seconds);
        setCyclesCompleted(tasks.pomodoros_completed);
        setStageName(`${tasks.service_stages.name}`);

        const phase = tasks.current_phase;
        if (phase === 'work') {
          setCurrentPhase('work');
        } else if (phase === 'longBreak') {
          setCurrentPhase('long_break');
        } else {
          setCurrentPhase('break');
        }
      } else {
        const { data: anyTask } = await supabase
          .from('pomodoro_tasks')
          .select(`
            *,
            service_stages!inner(name),
            employees!inner(full_name)
          `)
          .eq('session_id', session.id)
          .eq('is_completed', false)
          .order('task_order', { ascending: true })
          .limit(1)
          .maybeSingle();

        if (anyTask) {
          setActiveTaskDbId(anyTask.id);
          setHasActiveSession(true);
          setIsRunning(anyTask.is_running);
          setTimeRemaining(anyTask.timer_seconds);
          setCyclesCompleted(anyTask.pomodoros_completed);
          setStageName(`${anyTask.service_stages.name}`);

          const phase = anyTask.current_phase;
          if (phase === 'work') {
            setCurrentPhase('work');
          } else if (phase === 'longBreak') {
            setCurrentPhase('long_break');
          } else {
            setCurrentPhase('break');
          }
        } else {
          setHasActiveSession(false);
        }
      }
    } catch (error) {
      console.error('Error loading active session:', error);
    }
  };

  const startInterval = () => {
    if (intervalRef.current) return;

    intervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handlePhaseComplete();
          return 0;
        }
        return prev - 1;
      });

      if (activeTaskDbId) {
        supabase
          .from('pomodoro_tasks')
          .update({
            timer_seconds: timeRemaining - 1,
            total_seconds: supabase.sql`total_seconds + 1`
          })
          .eq('id', activeTaskDbId)
          .then();
      }
    }, 1000);
  };

  const stopInterval = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handlePhaseComplete = async () => {
    if (!activeTaskDbId) return;

    setIsRunning(false);

    if (currentPhase === 'work') {
      const newCycles = cyclesCompleted + 1;
      setCyclesCompleted(newCycles);

      if (newCycles >= settings.cycles_before_long_break) {
        setCurrentPhase('long_break');
        setTimeRemaining(settings.long_break_duration * 60);

        sendNotification(
          '⏸️ Hora da Pausa Longa!',
          `Você completou ${newCycles} pomodoros! Clique em PLAY para iniciar a pausa longa de ${settings.long_break_duration} minutos. Etapa: ${stageName}`
        );

        await supabase
          .from('pomodoro_tasks')
          .update({
            current_phase: 'longBreak',
            timer_seconds: settings.long_break_duration * 60,
            pomodoros_completed: newCycles,
            is_running: false
          })
          .eq('id', activeTaskDbId);
      } else {
        setCurrentPhase('break');
        setTimeRemaining(settings.break_duration * 60);

        sendNotification(
          '☕ Hora da Pausa!',
          `Pomodoro ${newCycles} concluído! Clique em PLAY para iniciar a pausa de ${settings.break_duration} minutos. Etapa: ${stageName}`
        );

        await supabase
          .from('pomodoro_tasks')
          .update({
            current_phase: 'shortBreak',
            timer_seconds: settings.break_duration * 60,
            pomodoros_completed: newCycles,
            is_running: false
          })
          .eq('id', activeTaskDbId);
      }
    } else {
      setCurrentPhase('work');
      setTimeRemaining(settings.work_duration * 60);

      sendNotification(
        '🎯 Pausa Finalizada!',
        `Clique em PLAY para voltar ao trabalho! Foque por ${settings.work_duration} minutos. Etapa: ${stageName}`
      );

      await supabase
        .from('pomodoro_tasks')
        .update({
          current_phase: 'work',
          timer_seconds: settings.work_duration * 60,
          is_running: false
        })
        .eq('id', activeTaskDbId);

      if (cyclesCompleted >= settings.cycles_before_long_break) {
        setCyclesCompleted(0);
        await supabase
          .from('pomodoro_tasks')
          .update({ pomodoros_completed: 0 })
          .eq('id', activeTaskDbId);
      }
    }
  };

  const handlePause = async () => {
    setIsRunning(false);
    if (activeTaskDbId) {
      await supabase
        .from('pomodoro_tasks')
        .update({
          is_running: false,
          timer_seconds: timeRemaining
        })
        .eq('id', activeTaskDbId);
    }
  };

  const handleResume = async () => {
    setIsRunning(true);
    if (activeTaskDbId) {
      await supabase
        .from('pomodoro_tasks')
        .update({
          is_running: true
        })
        .eq('id', activeTaskDbId);
    }
  };

  return null;
}
