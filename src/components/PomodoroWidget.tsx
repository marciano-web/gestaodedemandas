import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Maximize2, Minimize2, X } from 'lucide-react';

interface PomodoroWidgetProps {
  isMinimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
  currentPhase: 'work' | 'break' | 'long_break';
  timeRemaining: number;
  cyclesCompleted: number;
  maxCycles: number;
  isRunning: boolean;
  stageName?: string;
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
}

export default function PomodoroWidget({
  isMinimized,
  onToggleMinimize,
  onClose,
  currentPhase,
  timeRemaining,
  cyclesCompleted,
  maxCycles,
  isRunning,
  stageName,
  onPause,
  onResume,
  onStop
}: PomodoroWidgetProps) {
  const [position, setPosition] = useState({ x: window.innerWidth - 300, y: window.innerHeight - 400 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
    setIsDragging(true);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseLabel = (): string => {
    switch (currentPhase) {
      case 'work':
        return 'Trabalhando';
      case 'break':
        return 'Pausa';
      case 'long_break':
        return 'Pausa Longa';
      default:
        return 'Timer';
    }
  };

  const getPhaseColor = (): string => {
    switch (currentPhase) {
      case 'work':
        return 'bg-blue-500';
      case 'break':
        return 'bg-green-500';
      case 'long_break':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  const widgetContent = isMinimized ? (
    <div
      className="pomodoro-widget bg-white rounded-lg shadow-2xl border-2 border-gray-200 overflow-hidden hover:shadow-xl transition-shadow"
      style={{
        position: 'fixed',
        zIndex: 2147483647,
        width: '280px',
        left: `${position.x}px`,
        top: `${position.y}px`,
        cursor: isDragging ? 'grabbing' : 'default',
        pointerEvents: 'auto',
        isolation: 'isolate'
      }}
    >
        <div
          className={`${getPhaseColor()} text-white px-4 py-2 flex items-center justify-between cursor-grab active:cursor-grabbing`}
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-semibold">{getPhaseLabel()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Maximize2
              className="w-4 h-4 hover:scale-110 transition-transform cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMinimize();
              }}
            />
            <X
              className="w-4 h-4 hover:scale-110 transition-transform cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
            />
          </div>
        </div>

        <div className="p-4 bg-white">
          <div className="text-center mb-2">
            <div className="text-3xl font-mono font-bold text-gray-800">
              {formatTime(timeRemaining)}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {cyclesCompleted} / {maxCycles} ciclos
            </div>
          </div>

          {stageName && currentPhase === 'work' && (
            <div className="text-xs text-gray-600 text-center truncate">
              {stageName}
            </div>
          )}

          {currentPhase !== 'work' && (
            <div className="text-xs text-green-600 text-center flex items-center justify-center gap-1 mt-2">
              ☕ Aproveite sua pausa!
            </div>
          )}

          <div className="flex gap-2 mt-3">
            {isRunning ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPause?.();
                }}
                className="flex-1 px-3 py-1.5 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600 transition-colors"
              >
                Pausar
              </button>
            ) : (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onResume?.();
                }}
                className="flex-1 px-3 py-1.5 bg-green-500 text-white rounded text-sm hover:bg-green-600 transition-colors"
              >
                Continuar
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStop?.();
              }}
              className="flex-1 px-3 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition-colors"
            >
              Parar
            </button>
          </div>
        </div>
    </div>
  ) : (
    <div
      className="pomodoro-widget bg-white rounded-lg shadow-2xl border-2 border-gray-200 overflow-hidden"
      style={{
        position: 'fixed',
        zIndex: 2147483647,
        width: '380px',
        maxHeight: '600px',
        left: `${position.x}px`,
        top: `${position.y}px`,
        cursor: isDragging ? 'grabbing' : 'default',
        pointerEvents: 'auto',
        isolation: 'isolate'
      }}
    >
      <div
        className={`${getPhaseColor()} text-white px-4 py-3 flex items-center justify-between cursor-grab active:cursor-grabbing`}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          <span className="font-semibold">{getPhaseLabel()}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleMinimize();
            }}
            className="hover:bg-white/20 p-1 rounded transition-colors"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="hover:bg-white/20 p-1 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-6 bg-white">
        <div className="text-center mb-6">
          <div className="text-5xl font-mono font-bold text-gray-800 mb-2">
            {formatTime(timeRemaining)}
          </div>
          <div className="text-sm text-gray-500">
            Ciclos: {cyclesCompleted} / {maxCycles}
          </div>
        </div>

        {stageName && currentPhase === 'work' && (
          <div className="text-center text-gray-700 mb-4 p-3 bg-blue-50 rounded-lg">
            <div className="text-sm font-medium">{stageName}</div>
          </div>
        )}

        {currentPhase !== 'work' && (
          <div className="text-center mb-4 p-3 bg-green-50 rounded-lg">
            <div className="text-green-700 flex items-center justify-center gap-2">
              ☕ <span className="font-medium">Aproveite sua pausa!</span>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {isRunning ? (
            <button
              onClick={onPause}
              className="w-full px-4 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors font-medium"
            >
              Pausar Timer
            </button>
          ) : (
            <button
              onClick={onResume}
              className="w-full px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
            >
              Continuar
            </button>
          )}
          <button
            onClick={onStop}
            className="w-full px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
          >
            Parar Timer
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="text-xs text-gray-500 text-center">
            Clique em minimizar para continuar trabalhando
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(widgetContent, document.body);
}
