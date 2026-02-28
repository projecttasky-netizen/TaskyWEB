
import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
import { Task, TaskType, TaskStatus, Directive, AppUser, UserRole, Company, Message } from './types';
import { INITIAL_TASKS, DIRECTIVES as INITIAL_DIRECTIVES, USERS as INITIAL_USERS, SYSTEM_ROOT_ID, INITIAL_COMPANIES, SYSTEM_COMPANY_ID, TASKY_ORANGE, TASKY_LOGO } from './constants';
import { formatTasks, displayDate } from './services/taskService';
import StatCards from './components/StatCards';
import TaskForm from './components/TaskForm';
import DirectiveDetail from './components/DirectiveDetail';
import LoginForm from './components/LoginForm';
import UserManagement from './components/UserManagement';
import CompanyManagement from './components/CompanyManagement';
import MessagingCenter from './components/MessagingCenter';
import CalendarView from './components/CalendarView';
import NotificationCenter from './components/NotificationCenter';
import { translations, Language } from './translations';

// Firebase Imports
import { db, auth } from './firebase'; 

interface LanguageContextType {
  lang: Language;
  t: (key: keyof typeof translations['en']) => string;
  setLang: (lang: Language) => void;
  currentUser: AppUser | null;
  activeCompanyId: string;
  users: AppUser[];
  companies: Company[];
  directives: Directive[];
  messages: Message[];
  onImpersonate: (user: AppUser) => void;
  onSwitchCompany: (companyId: string) => void;
  onDeleteCompany: (companyId: string) => void;
  onSaveDirective: (directive: Directive) => void;
  onSendMessage: (msg: Partial<Message>) => void;
  onDeleteTask: (taskId: string) => Promise<void>;
  setView: (view: 'tasks' | 'users' | 'companies' | 'messages' | 'calendar') => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useTranslation must be used within a LanguageProvider');
  return context;
};

const cleanData = (obj: any) => {
  const newObj = { ...obj };
  Object.keys(newObj).forEach(key => {
    if (newObj[key] === undefined) {
      delete newObj[key];
    }
  });
  return newObj;
};

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('app_lang');
    return (saved as Language) || 'el';
  });

  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('app_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeCompanyId, setActiveCompanyId] = useState<string>(() => {
    const saved = localStorage.getItem('app_active_company');
    if (saved) return saved;
    const user = JSON.parse(localStorage.getItem('app_user') || 'null');
    return user?.companyIds?.[0] || SYSTEM_COMPANY_ID;
  });

  const [originalUser, setOriginalUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('app_original_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  
  const [dbStatus, setDbStatus] = useState<'connected' | 'error' | 'loading' | 'permission-denied'>('loading');
  const [quickTaskText, setQuickTaskText] = useState('');

  const isSystemRoot = currentUser?.id === SYSTEM_ROOT_ID || originalUser?.id === SYSTEM_ROOT_ID;
  const isTopManager = currentUser?.role === UserRole.TOP_MANAGER;

  const [view, setView] = useState<'tasks' | 'users' | 'companies' | 'messages' | 'calendar'>('tasks');
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [viewingDirective, setViewingDirective] = useState<Directive | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    localStorage.setItem('app_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (originalUser) {
      localStorage.setItem('app_original_user', JSON.stringify(originalUser));
    } else {
      localStorage.removeItem('app_original_user');
    }
  }, [originalUser]);

  const handleRegister = async (email: string, password: string, name: string) => {
    try {
      const res = await auth.createUserWithEmailAndPassword(email, password);
      const user = res.user;
      if (user) {
        const newUserProfile: AppUser = {
          id: user.uid,
          username: email,
          name: name,
          role: UserRole.USER,
          department: 'General',
          companyIds: [SYSTEM_COMPANY_ID] 
        };
        await db.collection("users").doc(user.uid).set(cleanData({ ...newUserProfile, createdAt: new Date() }));
        setCurrentUser(newUserProfile);
        setActiveCompanyId(newUserProfile.companyIds[0]);
      }
    } catch (err: any) {
      console.error("Registration Error:", err.message);
      throw err;
    }
  };

  const handleQuickAddTask = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && quickTaskText.trim()) {
      try {
        const text = quickTaskText.trim();
        const taskId = `TSK-${Date.now()}`;
        const newTask: Task = {
          id: taskId,
          subject: text,
          responsible: currentUser?.id || 'unknown',
          status: TaskStatus.PENDING,
          type: TaskType.ONE_TIME,
          companyId: activeCompanyId,
          comments: '',
          source: directives.length > 0 ? directives[0].id : 'manual',
          deadline: new Date().toISOString().split('T')[0]
        };
        setQuickTaskText('');
        await db.collection("tasks").doc(taskId).set(cleanData(newTask));
      } catch (error) {
        console.error("Persistence Error (Task):", error);
      }
    }
  };

  useEffect(() => {
    const errorHandler = (err: any) => {
      console.error("Firestore Error:", err);
      if (err.code === 'permission-denied') setDbStatus('permission-denied');
      else setDbStatus('error');
    };

    const unsubCompanies = db.collection('companies').onSnapshot((snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Company));
      setCompanies(data);
      if (data.length > 0) setDbStatus('connected');
      else if (dbStatus === 'loading') setDbStatus('error');
    }, errorHandler);

    const unsubUsers = db.collection('users').onSnapshot((snapshot) => {
      const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as AppUser));
      setUsers(data);
    }, errorHandler);

    const unsubDirectives = db.collection('directives').onSnapshot((snapshot) => {
      setDirectives(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Directive)));
    }, errorHandler);

    const unsubTasks = db.collection('tasks').onSnapshot((snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Task)));
    }, errorHandler);

    const unsubMessages = db.collection('messages').orderBy('timestamp', 'asc').onSnapshot((snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message)));
    }, errorHandler);

    return () => {
      unsubCompanies(); unsubUsers(); unsubDirectives(); unsubTasks(); unsubMessages();
    };
  }, []);

  const handleSaveTask = async (task: Task) => {
    try {
      let finalTask = { ...task };
      
      if (task.status === TaskStatus.COMPLETED && task.type === TaskType.REPEATING) {
        finalTask.status = TaskStatus.PENDING;
        finalTask.lastExecution = new Date().toISOString().split('T')[0];
        
        const historyId = `HIST-${task.id}-${Date.now()}`;
        const historyEntry: Task = {
          ...task,
          id: historyId,
          subject: `${task.subject} (${t('completed')})`,
          status: TaskStatus.COMPLETED,
          type: TaskType.ONE_TIME,
          deadline: new Date().toISOString().split('T')[0],
          nextExecution: new Date().toISOString().split('T')[0]
        };
        await db.collection('tasks').doc(historyId).set(cleanData(historyEntry));
      }

      await db.collection('tasks').doc(finalTask.id).set(cleanData({ ...finalTask, companyId: finalTask.companyId || activeCompanyId }));
      setShowForm(false);
      setEditingTask(undefined);
    } catch (e: any) { console.error(e); }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!taskId) return;
    if (window.confirm(t('confirmDeleteTask'))) {
      try {
        console.log(`Attempting to delete task: ${taskId}`);
        await db.collection('tasks').doc(taskId).delete();
        console.log(`Task ${taskId} deleted successfully from Firebase.`);
        setShowForm(false);
        setEditingTask(undefined);
      } catch (e: any) {
        console.error("Firebase Deletion Error:", e);
        alert(lang === 'el' ? `Σφάλμα κατά τη διαγραφή: ${e.message}` : `Deletion Error: ${e.message}`);
      }
    }
  };

  const handleSaveUser = async (user: AppUser) => {
    try { await db.collection('users').doc(user.id).set(cleanData(user)); } catch (e) { console.error(e); }
  };

  const handleSaveCompany = async (company: Company) => {
    if (!isSystemRoot) return;
    try { await db.collection('companies').doc(company.id).set(cleanData(company)); } catch (e) { console.error(e); }
  };

  const onSendMessage = async (msg: Partial<Message>) => {
    try {
      const msgId = `MSG-${Date.now()}`;
      const newMsg: Message = { 
        id: msgId, 
        senderId: currentUser?.id || '', 
        receiverId: msg.receiverId || '', 
        content: msg.content || '', 
        timestamp: new Date().toISOString(), 
        isSupport: msg.isSupport || false, 
        subject: msg.subject,
        fileData: msg.fileData,
        fileName: msg.fileName
      };
      await db.collection('messages').doc(msgId).set(cleanData(newMsg));
    } catch (e) { console.error(e); }
  };

  const onSaveDirective = async (directive: Directive) => {
    try { await db.collection('directives').doc(directive.id).set(cleanData(directive)); } catch (e) { console.error(e); }
  };

  const handleLogout = () => { 
    setCurrentUser(null); setOriginalUser(null); setView('tasks'); 
    localStorage.removeItem('app_user');
    localStorage.removeItem('app_original_user');
  };
  
  const handleImpersonate = (user: AppUser) => { 
    setOriginalUser(currentUser); 
    setCurrentUser(user); 
    setActiveCompanyId(user.companyIds[0]); 
    setView('tasks'); 
  };
  
  const handleStopImpersonation = () => { 
    if (originalUser) { 
      setCurrentUser(originalUser); 
      setOriginalUser(null); 
      setActiveCompanyId(originalUser.companyIds[0]); 
    } 
  };

  const handleSwitchCompany = (companyId: string) => { setActiveCompanyId(companyId); setView('tasks'); };

  const filteredCompanies = useMemo(() => {
    if (isSystemRoot) return companies;
    const userCompanyIds = currentUser?.companyIds || [];
    return companies.filter(c => userCompanyIds.includes(c.id));
  }, [companies, currentUser, isSystemRoot]);

  const currentCompany = useMemo(() => companies.find(c => c.id === activeCompanyId) || null, [activeCompanyId, companies]);
  
  const { pendingTasks, completedTasks, allVisibleTasks } = useMemo(() => {
    const filtered = tasks.filter(t => {
      if (activeCompanyId === SYSTEM_COMPANY_ID && isSystemRoot) return true;
      if (t.companyId !== activeCompanyId) return false;
      const isAdmin = currentUser?.role !== UserRole.USER || isSystemRoot;
      if (isAdmin) return true;
      return t.responsible === currentUser?.id;
    });
    
    const searched = searchTerm ? filtered.filter(t => t.subject.toLowerCase().includes(searchTerm.toLowerCase())) : filtered;
    const formatted = formatTasks(searched);
    
    return {
      pendingTasks: formatted.filter(t => t.status === TaskStatus.PENDING),
      completedTasks: formatted.filter(t => t.status === TaskStatus.COMPLETED),
      allVisibleTasks: formatted
    };
  }, [tasks, activeCompanyId, currentUser, isSystemRoot, searchTerm]);

  const todayStr = new Date().toISOString().split('T')[0];
  const overdueCount = useMemo(() => {
    return pendingTasks.filter(t => t.nextExecution && t.nextExecution < todayStr).length;
  }, [pendingTasks, todayStr]);

  const t = (key: keyof typeof translations['en']): string => {
    const translationSet = translations[lang] || translations['en'];
    return (translationSet as any)[key] || (translations['en'] as any)[key] || key;
  };

  useEffect(() => {
    const brandColor = (currentUser?.id === SYSTEM_ROOT_ID && activeCompanyId === SYSTEM_COMPANY_ID) 
      ? TASKY_ORANGE 
      : (currentCompany?.primaryColor || TASKY_ORANGE);
    
    document.documentElement.style.setProperty('--brand-primary', brandColor);
    
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : null;
    };
    
    const rgb = hexToRgb(brandColor);
    if (rgb) {
      const darken = (val: number) => Math.floor(val * 0.85);
      const darkBrand = `rgb(${darken(rgb.r)}, ${darken(rgb.g)}, ${darken(rgb.b)})`;
      document.documentElement.style.setProperty('--brand-dark', darkBrand);
      document.documentElement.style.setProperty('--brand-light', `${brandColor}12`);
    }
  }, [currentCompany, currentUser, activeCompanyId]);

  if (!currentUser) {
    return (
      <LanguageContext.Provider value={{ lang, t, setLang, currentUser, activeCompanyId, users, companies: filteredCompanies, directives, messages, onImpersonate: handleImpersonate, onSwitchCompany: handleSwitchCompany, onDeleteCompany: async (id) => { if (isSystemRoot) await db.collection('companies').doc(id).delete() }, onSaveDirective, onSendMessage, onDeleteTask: handleDeleteTask, setView }}>
        <LoginForm onLogin={(u) => { setCurrentUser(u); setActiveCompanyId(u.companyIds[0]); localStorage.setItem('app_user', JSON.stringify(u)); }} onRegister={handleRegister} />
      </LanguageContext.Provider>
    );
  }

  const renderTaskTable = (taskList: Task[], title: string, showEmpty: boolean = true) => (
    <div className="bg-white/80 backdrop-blur-md rounded-[2rem] border border-white/40 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.06)] overflow-hidden mb-8 transition-all hover:shadow-[0_20px_60px_-12px_rgba(0,0,0,0.08)]">
      <div className="px-8 py-3.5 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between">
         <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title} <span className="ml-1 px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full text-[8px]">{taskList.length}</span></h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50/10">
            <tr>
              <th className="px-8 py-3.5 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('taskSubject')}</th>
              <th className="px-8 py-3.5 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('source')}</th>
              <th className="px-8 py-3.5 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('nextExecution')}</th>
              <th className="px-8 py-3.5 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('attachFile')}</th>
              <th className="px-8 py-3.5 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {taskList.map(task => (
              <tr key={task.id} className="hover:bg-brand/[0.01] transition-colors group">
                <td className="px-8 py-3.5">
                  <div className="text-sm font-black text-slate-800 tracking-tight group-hover:text-brand transition-colors">{task.subject}</div>
                  <div className="text-[8px] text-slate-400 font-black uppercase mt-0.5 tracking-tighter opacity-50">REF: {task.id} {task.type === TaskType.REPEATING && <span className="ml-2 text-brand">⟳</span>}</div>
                </td>
                <td className="px-8 py-3.5">
                  <button onClick={() => { const d = directives.find(dir => dir.id === task.source); if (d) setViewingDirective(d); }} className="text-[9px] text-slate-500 font-black uppercase tracking-widest border-b border-transparent hover:border-brand/40 hover:text-brand transition-all">
                    {directives.find(d => d.id === task.source)?.title || 'Manual'}
                  </button>
                </td>
                <td className="px-8 py-3.5">
                  <div className={`text-sm font-black tracking-tight ${task.status === TaskStatus.PENDING && task.nextExecution && task.nextExecution < todayStr ? 'text-red-600' : 'text-slate-600'}`}>
                    {displayDate(task.nextExecution)}
                  </div>
                </td>
                <td className="px-8 py-3.5">
                  {task.fileData ? (
                    <button 
                      onClick={() => {
                          const link = document.createElement('a');
                          link.href = task.fileData!;
                          link.download = task.fileName || 'file';
                          link.click();
                      }}
                      className="flex items-center space-x-1 text-[9px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-700 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      <span className="truncate max-w-[80px]">{task.fileName || 'Doc'}</span>
                    </button>
                  ) : (
                    <span className="text-[8px] text-slate-300 font-black uppercase italic">None</span>
                  )}
                </td>
                <td className="px-8 py-3.5 text-right space-x-3">
                  <button onClick={() => { setEditingTask(task); setShowForm(true); }} className="text-slate-400 hover:text-brand font-black uppercase text-[9px] tracking-widest transition-all">{t('edit')}</button>
                  {(isSystemRoot || isTopManager) && (
                    <button onClick={() => handleDeleteTask(task.id)} className="text-red-400 hover:text-red-600 font-black uppercase text-[9px] tracking-widest transition-all">{t('delete')}</button>
                  )}
                  {task.status === TaskStatus.PENDING && (
                    <button 
                      onClick={() => {
                        handleSaveTask({ ...task, status: TaskStatus.COMPLETED });
                      }} 
                      className="bg-brand text-white px-3.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-lg shadow-brand/10 hover:bg-brand-dark transition-all active:scale-95"
                    >
                      {t('complete')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {showEmpty && taskList.length === 0 && (
              <tr>
                <td colSpan={5} className="px-8 py-10 text-center">
                  <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.3em]">{t('noTasksFound')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <LanguageContext.Provider value={{ lang, t, setLang, currentUser, activeCompanyId, users, companies: filteredCompanies, directives, messages, onImpersonate: handleImpersonate, onSwitchCompany: handleSwitchCompany, onDeleteCompany: async (id) => { if (isSystemRoot) await db.collection('companies').doc(id).delete() }, onSaveDirective, onSendMessage, onDeleteTask: handleDeleteTask, setView }}>
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col font-sans selection:bg-brand selection:text-white">
        <style>{`
          :root { 
            --brand-primary: ${TASKY_ORANGE}; 
            --brand-dark: #9a3412; 
            --brand-light: rgba(234, 88, 12, 0.05);
          }
          
          ::-webkit-scrollbar { width: 5px; height: 5px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08); border-radius: 10px; }
          ::-webkit-scrollbar-thumb:hover { background: var(--brand-primary); }

          .bg-brand { background-color: var(--brand-primary) !important; }
          .text-brand { color: var(--brand-primary) !important; }
          .border-brand { border-color: var(--brand-primary) !important; }
          
          .glass-header {
            background: rgba(15, 23, 42, 0.92);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          }

          .mesh-bg {
            position: fixed;
            top: 0; left: 0; width: 100%; height: 100%;
            z-index: -1;
            background-color: #f1f5f9;
            background-image: 
              radial-gradient(at 0% 0%, var(--brand-light) 0px, transparent 35%),
              radial-gradient(at 100% 100%, rgba(30, 58, 138, 0.02) 0px, transparent 35%);
          }

          @keyframes pulse-dot {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.3); opacity: 0.6; }
            100% { transform: scale(1); opacity: 1; }
          }
          .dot-animate { animation: pulse-dot 2.5s infinite ease-in-out; }

          .nav-button {
            position: relative;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .nav-button::after {
            content: '';
            position: absolute;
            bottom: -2px;
            left: 50%;
            width: 0;
            height: 2px;
            background: var(--brand-primary);
            transition: all 0.3s ease;
            transform: translateX(-50%);
            border-radius: 2px;
          }
          .nav-button.active::after {
            width: 60%;
          }
        `}</style>
        
        <div className="mesh-bg"></div>
        
        {originalUser && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-amber-600/95 backdrop-blur-md text-white px-6 py-2.5 rounded-full flex items-center space-x-6 shadow-[0_12px_24px_-6px_rgba(217,119,6,0.4)] border border-amber-500/30">
              <div className="flex items-center space-x-2.5">
                <div className="w-2 h-2 bg-white rounded-full dot-animate"></div>
                <span className="text-[9px] font-black uppercase tracking-widest whitespace-nowrap">
                  Admin Overlook: <span className="text-amber-100 italic ml-1">{currentUser?.name}</span>
                </span>
              </div>
              <div className="w-px h-3 bg-white/20"></div>
              <button
                onClick={handleStopImpersonation}
                className="bg-white text-amber-700 px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest hover:bg-amber-50 transition-all flex items-center active:scale-95"
              >
                Return to Admin
              </button>
            </div>
          </div>
        )}

        <header className="glass-header h-14 px-6 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center space-x-10">
            <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => setView('tasks')}>
              <div className="w-8 h-8 rounded-lg bg-white p-1 shadow-sm group-hover:scale-105 transition-transform duration-300">
                <img src={currentCompany?.logo || TASKY_LOGO} alt="Logo" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col hidden sm:flex">
                <span className="text-[11px] font-black uppercase tracking-tight text-white leading-none">{currentCompany?.name}</span>
                <span className="text-[6px] text-brand font-black uppercase tracking-[0.3em] mt-0.5">Control Panel</span>
              </div>
            </div>
            
            <nav className="flex space-x-1">
              {[
                { id: 'tasks', label: t('tasks'), icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
                { id: 'calendar', label: t('calendar'), icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
                { id: 'messages', label: t('messages'), icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z' }
              ].map(item => (
                <button 
                  key={item.id}
                  onClick={() => setView(item.id as any)} 
                  className={`nav-button px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 ${view === item.id ? 'active text-brand' : 'text-slate-400 hover:text-white'}`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={item.icon} /></svg>
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              ))}
              {(currentUser.role !== UserRole.USER || isSystemRoot) && (
                <button onClick={() => setView('users')} className={`nav-button px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 ${view === 'users' ? 'active text-brand' : 'text-slate-400 hover:text-white'}`}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  <span className="hidden md:inline">{t('users')}</span>
                </button>
              )}
              {(isSystemRoot || filteredCompanies.length > 1) && (
                <button onClick={() => setView('companies')} className={`nav-button px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 ${view === 'companies' ? 'active text-brand' : 'text-slate-400 hover:text-white'}`}>
                   <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5" /></svg>
                   <span className="hidden md:inline">{t('companies')}</span>
                </button>
              )}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5 hidden xs:flex">
              <button onClick={() => setLang('el')} className={`px-2 py-0.5 rounded text-[8px] font-black tracking-widest transition-all ${lang === 'el' ? 'bg-brand text-white' : 'text-slate-500 hover:text-slate-300'}`}>EL</button>
              <button onClick={() => setLang('en')} className={`px-2 py-0.5 rounded text-[8px] font-black tracking-widest transition-all ${lang === 'en' ? 'bg-brand text-white' : 'text-slate-500 hover:text-slate-300'}`}>EN</button>
            </div>

            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-9 h-9 flex items-center justify-center bg-white/5 rounded-lg hover:text-brand hover:bg-white/10 transition-all relative border border-white/5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {overdueCount > 0 && (
                  <span className="absolute top-1 right-1 w-3 h-3 bg-red-600 text-white rounded-full flex items-center justify-center text-[6px] font-black shadow-lg dot-animate">
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 z-[70] animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <NotificationCenter 
                    overdueTasks={pendingTasks.filter(t => t.nextExecution && t.nextExecution < todayStr)} 
                    onClose={() => setShowNotifications(false)} 
                    onTaskClick={(t) => {
                      setEditingTask(t);
                      setShowForm(true);
                      setShowNotifications(false);
                    }}
                  />
                </div>
              )}
            </div>

            <button onClick={handleLogout} className="w-9 h-9 flex items-center justify-center bg-white/5 rounded-lg hover:text-red-400 hover:bg-red-400/10 transition-all border border-white/5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-10">
          {view === 'tasks' && (
            <>
              <div className="bg-slate-900 rounded-[2rem] p-8 md:p-12 text-white relative overflow-hidden group shadow-2xl">
                <div className="absolute top-0 right-0 w-[25%] h-full bg-brand/5 skew-x-[-12deg] translate-x-12 pointer-events-none group-hover:bg-brand/10 transition-all duration-700"></div>
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                  <div className="flex-1 w-full">
                    <h2 className="text-4xl font-black uppercase tracking-tighter leading-none mb-3">{t('tasks')}</h2>
                    <div className="max-w-md">
                      <div className="relative">
                        <input 
                          className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-4 text-xs font-bold text-white placeholder-slate-500 outline-none focus:ring-4 focus:ring-brand/10 focus:bg-white/10 transition-all caret-brand"
                          placeholder={t('searchPlaceholder')}
                          value={quickTaskText}
                          onChange={(e) => setQuickTaskText(e.target.value)}
                          onKeyDown={handleQuickAddTask}
                        />
                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setShowForm(true)} className="w-full md:w-auto bg-brand text-white px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-brand/20 hover:bg-brand-dark transition-all flex items-center justify-center hover:-translate-y-1 active:translate-y-0">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
                    {t('addObligation')}
                  </button>
                </div>
              </div>

              <StatCards tasks={[...pendingTasks, ...completedTasks]} />
              
              <div className="space-y-12 mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {renderTaskTable(pendingTasks, t('pendingActions'))}
                {completedTasks.length > 0 && renderTaskTable(completedTasks, t('history'), false)}
              </div>
            </>
          )}
          {view === 'calendar' && <CalendarView tasks={allVisibleTasks} onTaskClick={(t) => { setEditingTask(t); setShowForm(true); }} />}
          {view === 'messages' && <MessagingCenter />}
          {view === 'users' && <UserManagement onSaveUser={handleSaveUser} onDeleteUser={async (id) => { await db.collection('users').doc(id).delete() }} />}
          {view === 'companies' && <CompanyManagement companies={filteredCompanies} onSave={handleSaveCompany} />}
        </main>

        <footer className="py-6 px-6 border-t border-slate-200 mt-auto bg-white/30 backdrop-blur-sm">
           <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center opacity-30">
              <p className="text-[7px] font-black uppercase tracking-[0.4em] text-slate-500 mb-2 md:mb-0">
                TASKY Operating System &copy; {new Date().getFullYear()}
              </p>
              <div className="flex space-x-6 text-[7px] font-black uppercase tracking-widest text-slate-400">
                 <span>Vault-Grade Encryption</span>
                 <span>Real-time Sync</span>
              </div>
           </div>
        </footer>

        {showForm && <TaskForm onSave={handleSaveTask} onCancel={() => { setShowForm(false); setEditingTask(undefined); }} editingTask={editingTask} />}
        {viewingDirective && <DirectiveDetail directive={viewingDirective} onClose={() => setViewingDirective(undefined)} />}
      </div>
    </LanguageContext.Provider>
  );
};

export default App;
