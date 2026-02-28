
import React, { useState, useMemo } from 'react';
import { Task, TaskStatus } from '../types';
import { useTranslation } from '../App';
import { getProjectedTasks } from '../services/taskService';

interface CalendarViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ tasks, onTaskClick }) => {
  const { lang, t } = useTranslation();
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)

  const monthNames = lang === 'el' 
    ? ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος']
    : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const dayLabels = lang === 'el'
    ? ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  /**
   * Για το ημερολόγιο, θέλουμε να βλέπουμε όχι μόνο την "επόμενη" εκτέλεση,
   * αλλά και όλες τις μελλοντικές εμφανίσεις των επαναλαμβανόμενων εργασιών
   * μέσα στο τρέχον εύρος του μήνα.
   */
  const tasksByDate = useMemo(() => {
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0);
    
    // Χρησιμοποιούμε τη συνάρτηση προβολής μελλοντικών εμφανίσεων
    const projectedTasks = getProjectedTasks(tasks, startDate, endDate);
    
    const map: Record<string, Task[]> = {};
    projectedTasks.forEach(task => {
      if (task.nextExecution) {
        const dateKey = task.nextExecution; // Format: YYYY-MM-DD
        if (!map[dateKey]) map[dateKey] = [];
        map[dateKey].push(task);
      }
    });
    return map;
  }, [tasks, year, month]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-8 bg-slate-900 flex items-center justify-between text-white">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tighter">{monthNames[month]}</h2>
          <p className="text-[10px] text-brand font-black uppercase tracking-[0.3em] mt-1">{year}</p>
        </div>
        <div className="flex space-x-4">
          <button onClick={handlePrevMonth} className="w-12 h-12 rounded-2xl bg-white/10 hover:bg-brand transition-all flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={handleNextMonth} className="w-12 h-12 rounded-2xl bg-white/10 hover:bg-brand transition-all flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-7 gap-px bg-slate-100 border border-slate-100 rounded-3xl overflow-hidden shadow-inner">
          {dayLabels.map(label => (
            <div key={label} className="bg-slate-50 py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
              {label}
            </div>
          ))}
          {calendarDays.map((day, idx) => {
            const dateKey = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;
            const dayTasks = dateKey ? (tasksByDate[dateKey] || []) : [];
            const isToday = dateKey === todayStr;

            return (
              <div key={idx} className={`min-h-[140px] p-2 bg-white relative group transition-colors ${day ? 'hover:bg-slate-50' : 'bg-slate-50/30'}`}>
                {day && (
                  <>
                    <div className="flex justify-between items-start mb-2">
                      <span className={`w-7 h-7 flex items-center justify-center rounded-full text-[11px] font-black transition-colors ${isToday ? 'bg-brand text-white shadow-lg' : 'text-slate-400 group-hover:text-slate-900'}`}>
                        {day}
                      </span>
                    </div>
                    <div className="space-y-1 overflow-y-auto max-h-[90px] custom-scrollbar">
                      {dayTasks.map(task => {
                        const isOverdue = task.status === TaskStatus.PENDING && dateKey && dateKey < todayStr;
                        // Αν το ID περιέχει "proj", είναι προβολή μελλοντικής επανάληψης
                        const isProjected = task.id.includes('-proj-');
                        
                        return (
                          <button
                            key={task.id}
                            onClick={() => {
                              // Αν είναι προβολή, ανοίγουμε την αρχική εργασία για επεξεργασία
                              const originalId = isProjected ? task.id.split('-proj-')[0] : task.id;
                              // Βρίσκουμε την αυθεντική εργασία από τη λίστα tasks (της παραμέτρου props)
                              const original = tasks.find(t => t.id === originalId);
                              if (original) onTaskClick(original);
                              else onTaskClick(task);
                            }}
                            className={`w-full text-left p-1 rounded-lg text-[9px] font-black uppercase truncate transition-all border ${
                              task.status === TaskStatus.COMPLETED 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-100 opacity-40' 
                                : isOverdue
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : isProjected
                                    ? 'bg-blue-50 text-blue-600 border-blue-100 border-dashed'
                                    : 'bg-brand/5 text-brand border-brand/10 hover:bg-brand hover:text-white'
                            }`}
                            title={`${task.subject} - ${task.responsible}`}
                          >
                            {task.subject} {isProjected && '⟳'}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
