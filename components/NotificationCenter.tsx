
import React from 'react';
import { Task } from '../types';
import { useTranslation } from '../App';
import { displayDate } from '../services/taskService';

interface NotificationCenterProps {
  overdueTasks: Task[];
  onClose: () => void;
  onTaskClick: (task: Task) => void;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({ overdueTasks, onClose, onTaskClick }) => {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden ring-1 ring-black/5">
      <div className="p-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">{t('notifications')}</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="max-h-[400px] overflow-y-auto custom-scrollbar p-4 space-y-3">
        {overdueTasks.length > 0 ? (
          overdueTasks.map(task => (
            <button
              key={task.id}
              onClick={() => onTaskClick(task)}
              className="w-full text-left p-4 rounded-2xl bg-red-50/50 border border-red-100 hover:bg-red-50 transition-all group"
            >
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <div>
                  <div className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-0.5">{t('urgentTask')}</div>
                  <div className="text-sm font-bold text-slate-900 mb-1 group-hover:text-red-700 transition-colors">{task.subject}</div>
                  <div className="text-[9px] font-black text-slate-400 uppercase">
                    {t('overdueSince')}: <span className="text-red-500">{displayDate(task.nextExecution)}</span>
                  </div>
                </div>
              </div>
            </button>
          ))
        ) : (
          <div className="py-10 text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('noNotifications')}</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-50 bg-slate-50/30">
         <button 
           onClick={() => { onClose(); /* Navigation logic is handled via App view state or just closing */ }} 
           className="w-full py-3 bg-white border border-slate-200 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 hover:bg-slate-100 transition-all"
         >
           {t('viewAllTasks')}
         </button>
      </div>
    </div>
  );
};

export default NotificationCenter;
