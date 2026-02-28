
import React from 'react';
import { Task, TaskStatus } from '../types';
import { useTranslation } from '../App';
import { SYSTEM_ROOT_ID, SYSTEM_COMPANY_ID } from '../constants';

interface StatCardsProps {
  tasks: Task[];
}

const StatCards: React.FC<StatCardsProps> = ({ tasks }) => {
  const { t, currentUser, activeCompanyId } = useTranslation();
  const today = new Date().toISOString().split('T')[0];
  
  const pending = tasks.filter(t => t.status === TaskStatus.PENDING).length;
  const overdue = tasks.filter(t => t.status === TaskStatus.PENDING && t.nextExecution && t.nextExecution < today).length;
  const completed = tasks.filter(t => t.status === TaskStatus.COMPLETED).length;

  const isGlobalView = currentUser?.id === SYSTEM_ROOT_ID && activeCompanyId === SYSTEM_COMPANY_ID;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {/* Pending Actions */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 flex items-center group hover:shadow-[0_30px_70px_rgba(0,0,0,0.06)] hover:-translate-y-1.5 transition-all duration-500 cursor-pointer relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"></div>
        <div className="w-16 h-16 bg-brand-light text-brand rounded-[1.5rem] flex items-center justify-center mr-6 border border-brand/20 shadow-inner group-hover:bg-brand group-hover:text-white transition-colors">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">
            {isGlobalView ? 'Global Pending' : t('pendingActions')}
          </p>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">{pending}</p>
        </div>
      </div>
      
      {/* Overdue Tasks */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 flex items-center group hover:shadow-[0_30px_70px_rgba(0,0,0,0.06)] hover:-translate-y-1.5 transition-all duration-500 cursor-pointer relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"></div>
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-[1.5rem] flex items-center justify-center mr-6 border border-red-100 shadow-inner group-hover:bg-red-600 group-hover:text-white transition-colors">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">
            {isGlobalView ? 'Global Overdue' : t('overdueTasks')}
          </p>
          <p className="text-3xl font-black text-red-600 tracking-tighter">{overdue}</p>
        </div>
      </div>

      {/* History */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 flex items-center group hover:shadow-[0_30px_70px_rgba(0,0,0,0.06)] hover:-translate-y-1.5 transition-all duration-500 cursor-pointer relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"></div>
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-[1.5rem] flex items-center justify-center mr-6 border border-emerald-100 shadow-inner group-hover:bg-emerald-600 group-hover:text-white transition-colors">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">
            {isGlobalView ? 'Global Completed' : t('history')}
          </p>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">{completed}</p>
        </div>
      </div>
    </div>
  );
};

export default StatCards;
