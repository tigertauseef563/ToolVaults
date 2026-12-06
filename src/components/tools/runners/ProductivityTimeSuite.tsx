import React, { useState, useEffect, useRef } from 'react';
import {
  CheckSquare,
  Sparkles,
  Timer,
  Clock,
  Calendar,
  Plus,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Check,
  Dices,
  Layers,
  Flag
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ProductivityTimeSuiteProps {
  initialTool?: 'todo' | 'decision' | 'stopwatch' | 'study-planner' | 'exam-countdown';
}

export const ProductivityTimeSuite: React.FC<ProductivityTimeSuiteProps> = ({ initialTool = 'todo' }) => {
  const [activeTab, setActiveTab] = useState<'todo' | 'decision' | 'stopwatch' | 'study-planner' | 'exam-countdown'>(
    initialTool
  );

  // 1. Todo List State
  const [todos, setTodos] = useState<
    Array<{ id: string; text: string; completed: boolean; priority: 'urgent' | 'normal' | 'low' }>
  >([
    { id: '1', text: 'Review algorithmic complexities for midterm exam', completed: false, priority: 'urgent' },
    { id: '2', text: 'Compress and package project documentation PDF', completed: true, priority: 'normal' },
    { id: '3', text: 'Generate high-res social media banners', completed: false, priority: 'low' }
  ]);
  const [newTodoText, setNewTodoText] = useState('');
  const [newTodoPriority, setNewTodoPriority] = useState<'urgent' | 'normal' | 'low'>('normal');
  const [todoFilter, setTodoFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const addTodo = () => {
    if (!newTodoText.trim()) return;
    setTodos([
      ...todos,
      {
        id: `td-${Date.now()}`,
        text: newTodoText.trim(),
        completed: false,
        priority: newTodoPriority
      }
    ]);
    setNewTodoText('');
  };

  const toggleTodo = (id: string) => {
    setTodos(todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTodo = (id: string) => {
    setTodos(todos.filter((t) => t.id !== id));
  };

  // 2. Decision Maker State
  const [decisionChoices, setDecisionChoices] = useState<string[]>([
    'Launch on ProductHunt today',
    'Refactor core backend pipeline',
    'Collect user feedback surveys',
    'Take a 30-minute walk and brainstorm'
  ]);
  const [newChoiceInput, setNewChoiceInput] = useState('');
  const [selectedDecision, setSelectedDecision] = useState<string | null>(null);
  const [isDeciding, setIsDeciding] = useState(false);
  const [diceRoll, setDiceRoll] = useState<number | null>(null);
  const [coinResult, setCoinResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const decisionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (decisionIntervalRef.current) clearInterval(decisionIntervalRef.current);
    };
  }, []);

  const pickRandomDecision = () => {
    if (decisionChoices.length === 0) return;
    if (decisionIntervalRef.current) clearInterval(decisionIntervalRef.current);
    setIsDeciding(true);
    let count = 0;
    decisionIntervalRef.current = setInterval(() => {
      setSelectedDecision(decisionChoices[Math.floor(Math.random() * decisionChoices.length)]);
      count++;
      if (count > 12) {
        if (decisionIntervalRef.current) clearInterval(decisionIntervalRef.current);
        decisionIntervalRef.current = null;
        setIsDeciding(false);
        confetti({ particleCount: 50, spread: 60 });
      }
    }, 80);
  };

  const rollDice = () => {
    const val = Math.floor(Math.random() * 6) + 1;
    setDiceRoll(val);
    confetti({ particleCount: 25, spread: 45 });
  };

  const flipCoin = () => {
    const res = Math.random() > 0.5 ? 'HEADS' : 'TAILS';
    setCoinResult(res);
  };

  // 3. Stopwatch State
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const stopwatchRef = useRef<any>(null);

  useEffect(() => {
    if (stopwatchRunning) {
      stopwatchRef.current = setInterval(() => {
        setStopwatchTime((t) => t + 10);
      }, 10);
    } else {
      clearInterval(stopwatchRef.current);
    }
    return () => clearInterval(stopwatchRef.current);
  }, [stopwatchRunning]);

  const formatStopwatch = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
  };

  const recordLap = () => {
    if (stopwatchRunning) {
      setLaps([stopwatchTime, ...laps]);
    }
  };

  const resetStopwatch = () => {
    setStopwatchRunning(false);
    setStopwatchTime(0);
    setLaps([]);
  };

  // 4. Study Planner State
  const [studyPlan, setStudyPlan] = useState<
    Array<{ subject: string; targetHours: number; completedHours: number; color: string }>
  >([
    { subject: 'Data Structures & Algorithms', targetHours: 12, completedHours: 8, color: 'bg-indigo-500' },
    { subject: 'Web Architecture & Protocols', targetHours: 8, completedHours: 5, color: 'bg-cyan-500' },
    { subject: 'Operating Systems & Concurrency', targetHours: 10, completedHours: 4, color: 'bg-emerald-500' },
    { subject: 'Discrete Mathematics', targetHours: 6, completedHours: 6, color: 'bg-amber-500' }
  ]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectHours, setNewSubjectHours] = useState(10);

  const addSubject = () => {
    if (!newSubjectName.trim()) return;
    const safeHours = Math.max(1, Math.min(500, Number(newSubjectHours) || 1));
    setStudyPlan([
      ...studyPlan,
      {
        subject: newSubjectName.trim(),
        targetHours: safeHours,
        completedHours: 0,
        color: 'bg-indigo-500'
      }
    ]);
    setNewSubjectName('');
  };

  // 5. Exam Countdown State
  const formatFutureLocalDateTime = (daysAhead: number, hour = 9) => {
    const d = new Date(Date.now() + daysAhead * 86400000);
    d.setHours(hour, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  };

  const [exams, setExams] = useState<
    Array<{ id: string; name: string; targetDate: string }>
  >(() => [
    { id: '1', name: 'Final Semester Examinations', targetDate: formatFutureLocalDateTime(7, 9) },
    { id: '2', name: 'Software Engineering Capstone Defense', targetDate: formatFutureLocalDateTime(21, 14) },
    { id: '3', name: 'GRE / Graduate Record Exam', targetDate: formatFutureLocalDateTime(45, 10) }
  ]);
  const [newExamName, setNewExamName] = useState('');
  const [newExamDate, setNewExamDate] = useState(() => formatFutureLocalDateTime(14, 9));

  const [currentTime, setCurrentTime] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getRemainingTime = (targetDateStr: string) => {
    const target = new Date(targetDateStr).getTime();
    if (!Number.isFinite(target)) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
    }
    const diff = Math.max(0, target - currentTime);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { days, hours, minutes, seconds, isPast: diff === 0 };
  };

  const addExam = () => {
    if (!newExamName.trim() || !newExamDate) return;
    const parsed = new Date(newExamDate).getTime();
    if (!Number.isFinite(parsed)) return;
    setExams([
      ...exams,
      {
        id: `exam-${Date.now()}`,
        name: newExamName.trim(),
        targetDate: newExamDate
      }
    ]);
    setNewExamName('');
  };

  return (
    <div id="productivity-time-runner" className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'todo', label: 'Todo & Focus Tasks', icon: CheckSquare },
          { id: 'decision', label: 'Decision Maker & Dice', icon: Sparkles },
          { id: 'stopwatch', label: 'Precision Stopwatch', icon: Timer },
          { id: 'study-planner', label: 'Study Hours Planner', icon: Layers },
          { id: 'exam-countdown', label: 'Exam Countdown Ticker', icon: Clock }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Todo List */}
      {activeTab === 'todo' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newTodoText}
              onChange={(e) => setNewTodoText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTodo()}
              placeholder="Add a new task or study goal..."
              className="flex-1 px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
            <select
              value={newTodoPriority}
              onChange={(e) => setNewTodoPriority(e.target.value as any)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="urgent">High Priority</option>
              <option value="normal">Normal</option>
              <option value="low">Low Priority</option>
            </select>
            <button
              onClick={addTodo}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex gap-1.5">
              {(['all', 'pending', 'completed'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setTodoFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    todoFilter === f
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400">
              {todos.filter((t) => t.completed).length} of {todos.length} completed
            </span>
          </div>

          <div className="space-y-2">
            {todos
              .filter((t) => {
                if (todoFilter === 'pending') return !t.completed;
                if (todoFilter === 'completed') return t.completed;
                return true;
              })
              .map((todo) => (
                <div
                  key={todo.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 transition-all hover:bg-slate-100/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => toggleTodo(todo.id)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                        todo.completed
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {todo.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <span
                      className={`text-xs sm:text-sm truncate ${
                        todo.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {todo.text}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        todo.priority === 'urgent'
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                          : todo.priority === 'normal'
                          ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {todo.priority}
                    </span>
                    <button
                      onClick={() => deleteTodo(todo.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 2. Decision Maker */}
      {activeTab === 'decision' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Random Choice Generator */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                Random Decision Selector
              </h3>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newChoiceInput}
                  onChange={(e) => setNewChoiceInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newChoiceInput.trim()) {
                      setDecisionChoices([...decisionChoices, newChoiceInput.trim()]);
                      setNewChoiceInput('');
                    }
                  }}
                  placeholder="Add alternative choice..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <button
                  onClick={() => {
                    if (newChoiceInput.trim()) {
                      setDecisionChoices([...decisionChoices, newChoiceInput.trim()]);
                      setNewChoiceInput('');
                    }
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Add
                </button>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {decisionChoices.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <span>{c}</span>
                    <button
                      onClick={() => setDecisionChoices(decisionChoices.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={pickRandomDecision}
                disabled={isDeciding || decisionChoices.length === 0}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isDeciding ? 'Choosing Decision...' : 'Pick My Choice For Me'}</span>
              </button>

              {selectedDecision && (
                <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-center animate-in zoom-in-95 duration-150">
                  <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-wider">
                    Recommended Decision
                  </span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1">"{selectedDecision}"</p>
                </div>
              )}
            </div>

            {/* Quick Random Mini Tools (Dice & Coin) */}
            <div className="space-y-4 md:border-l md:border-slate-100 md:dark:border-slate-800 md:pl-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Dices className="w-4 h-4 text-emerald-500" />
                Quick Randomizers (Dice & Coin)
              </h3>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Roll 6-Sided Die:</span>
                  <button
                    onClick={rollDice}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shadow-xs"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Roll Die</span>
                  </button>
                </div>
                {diceRoll && (
                  <div className="text-center py-2">
                    <span className="text-4xl font-black text-slate-900 dark:text-white">🎲 {diceRoll}</span>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Flip Coin:</span>
                  <button
                    onClick={flipCoin}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center gap-1 shadow-xs"
                  >
                    <span>Flip Coin</span>
                  </button>
                </div>
                {coinResult && (
                  <div className="text-center py-2">
                    <span className="text-3xl font-black text-amber-600 dark:text-amber-400">🪙 {coinResult}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Precision Stopwatch */}
      {activeTab === 'stopwatch' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-6 text-center">
          <p className="font-mono text-5xl sm:text-7xl font-black tracking-tight text-slate-900 dark:text-white">
            {formatStopwatch(stopwatchTime)}
          </p>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setStopwatchRunning(!stopwatchRunning)}
              className={`px-6 py-3 rounded-2xl text-xs font-bold text-white flex items-center gap-2 shadow-md transition-all ${
                stopwatchRunning ? 'bg-amber-600 hover:bg-amber-500' : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
            >
              {stopwatchRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{stopwatchRunning ? 'Pause' : 'Start Timer'}</span>
            </button>

            <button
              onClick={recordLap}
              disabled={!stopwatchRunning}
              className="px-5 py-3 rounded-2xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 disabled:opacity-40 flex items-center gap-2"
            >
              <Flag className="w-4 h-4" />
              <span>Lap Split</span>
            </button>

            <button
              onClick={resetStopwatch}
              className="px-5 py-3 rounded-2xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          {laps.length > 0 && (
            <div className="max-w-md mx-auto space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800 text-left">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Recorded Laps</span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                {laps.map((lap, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">Lap #{laps.length - idx}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{formatStopwatch(lap)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Study Planner */}
      {activeTab === 'study-planner' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="Course or subject name..."
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="number"
              min="1"
              max="500"
              value={newSubjectHours}
              onChange={(e) => setNewSubjectHours(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
              className="w-24 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              onClick={addSubject}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Subject</span>
            </button>
          </div>

          <div className="space-y-4">
            {studyPlan.map((s, idx) => {
              const safeTarget = Math.max(1, s.targetHours);
              const pct = Math.min(100, Math.round((s.completedHours / safeTarget) * 100));
              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{s.subject}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-slate-500">
                        {s.completedHours}h / {safeTarget}h ({pct}%)
                      </span>
                      <button
                        onClick={() => {
                          const copy = [...studyPlan];
                          copy[idx] = {
                            ...copy[idx],
                            completedHours: Math.min(safeTarget, copy[idx].completedHours + 1),
                          };
                          setStudyPlan(copy);
                        }}
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                      >
                        +1 Hour Studied
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudyPlan(studyPlan.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                        title="Remove subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Exam Countdown */}
      {activeTab === 'exam-countdown' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newExamName}
              onChange={(e) => setNewExamName(e.target.value)}
              placeholder="Exam or project deadline name..."
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="datetime-local"
              value={newExamDate}
              onChange={(e) => setNewExamDate(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              onClick={addExam}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Track Exam</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((exam) => {
              const rem = getRemainingTime(exam.targetDate);
              return (
                <div
                  key={exam.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{exam.name}</p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-semibold text-slate-400">
                        {new Date(exam.targetDate).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExams(exams.filter((ex) => ex.id !== exam.id))}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                        title="Remove exam"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <span className="font-mono font-black text-lg text-slate-900 dark:text-white">{rem.days}</span>
                      <span className="text-[10px] text-slate-400 block uppercase">Days</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <span className="font-mono font-black text-lg text-slate-900 dark:text-white">{rem.hours}</span>
                      <span className="text-[10px] text-slate-400 block uppercase">Hours</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <span className="font-mono font-black text-lg text-slate-900 dark:text-white">{rem.minutes}</span>
                      <span className="text-[10px] text-slate-400 block uppercase">Mins</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <span className="font-mono font-black text-lg text-indigo-600 dark:text-indigo-400">
                        {rem.seconds}
                      </span>
                      <span className="text-[10px] text-slate-400 block uppercase">Secs</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
