
import React, { useState, useEffect } from 'react';
import { Task, TaskType, TaskStatus, UserRole, Directive, Company } from '../types';
import { useTranslation } from '../App';
import { SYSTEM_COMPANY_ID, SYSTEM_ROOT_ID } from '../constants';
import { displayDate, parseDate, isValidDate } from '../services/taskService';

interface TaskFormProps {
  onSave: (task: Task) => void;
  onCancel: () => void;
  editingTask?: Task;
}

const TaskForm: React.FC<TaskFormProps> = ({ onSave, onCancel, editingTask }) => {
  const { t, lang, currentUser, users, directives, onSaveDirective, onDeleteTask, activeCompanyId, companies } = useTranslation();
  
  const isTopManager = currentUser?.role === UserRole.TOP_MANAGER;
  const isSupervisor = currentUser?.role === UserRole.SUPERVISOR;
  const isUser = currentUser?.role === UserRole.USER;
  const isSystemRoot = currentUser?.id === SYSTEM_ROOT_ID;

  const canEditRules = isTopManager || isSupervisor || (!editingTask && isUser) || isSystemRoot;
  const canReassign = isTopManager || isSupervisor || isSystemRoot;
  const canEditStatus = isTopManager || isSupervisor || isSystemRoot || (isUser && currentUser?.id === editingTask?.responsible);
  const canAddSource = !isUser || isSystemRoot;
  const canDelete = isSystemRoot || isTopManager;

  const [showDirectiveForm, setShowDirectiveForm] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  
  const [newDirective, setNewDirective] = useState<Partial<Directive>>({
    title: '',
    description: '',
    checkpoints: [],
    fileData: '',
    fileName: ''
  });

  const [uiDeadline, setUiDeadline] = useState('');
  const [uiLastExecution, setUiLastExecution] = useState('');

  const [formData, setFormData] = useState<Partial<Task>>(
    editingTask || {
      id: `TSK-${Date.now()}`,
      subject: '',
      source: directives.length > 0 ? directives[0].id : '',
      responsible: currentUser?.id || '',
      type: TaskType.ONE_TIME,
      status: TaskStatus.PENDING,
      comments: '',
      intervalDays: 30,
      isPrivate: false,
      companyId: activeCompanyId === SYSTEM_COMPANY_ID ? (companies.find(c => c.id !== SYSTEM_COMPANY_ID)?.id || '') : activeCompanyId
    }
  );

  useEffect(() => {
    if (formData.deadline) setUiDeadline(displayDate(formData.deadline));
    if (formData.lastExecution) setUiLastExecution(displayDate(formData.lastExecution));
  }, []);

  const handleSourceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewDirective(prev => ({
          ...prev,
          fileData: reader.result as string,
          fileName: file.name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTaskFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          fileData: reader.result as string,
          fileName: file.name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const availableResponsibleUsers = React.useMemo(() => {
    if (!currentUser) return [];
    const targetCompanyId = formData.companyId || activeCompanyId;
    
    const companyUsers = users.filter(u => {
      const isMember = u.companyIds.includes(targetCompanyId);
      const isSelectable = !u.isHidden || u.id === currentUser.id;
      if (targetCompanyId === SYSTEM_COMPANY_ID) return isSelectable;
      return isMember && isSelectable;
    });

    const eliasUser = users.find(u => u.id === SYSTEM_ROOT_ID);
    const hasElias = companyUsers.some(u => u.id === SYSTEM_ROOT_ID);
    
    let resultList = companyUsers;
    if (isSystemRoot && eliasUser && !hasElias) {
      resultList = [eliasUser, ...companyUsers];
    }

    if (isSystemRoot || isTopManager || isSupervisor) return resultList;
    return resultList.filter(u => u.id === currentUser.id);
  }, [currentUser, users, isTopManager, isSupervisor, isSystemRoot, formData.companyId, activeCompanyId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDateError(null);

    let finalDeadline = formData.deadline;
    let finalLastExecution = formData.lastExecution;

    if (formData.type === TaskType.ONE_TIME) {
      if (!isValidDate(uiDeadline)) {
        setDateError(lang === 'el' ? "Παρακαλώ εισάγετε έγκυρη ημερομηνία (ΗΗ-ΜΜ-ΕΕΕΕ)" : "Please enter a valid date (DD-MM-YYYY)");
        return;
      }
      finalDeadline = parseDate(uiDeadline);
    } else {
      if (uiLastExecution) {
        if (!isValidDate(uiLastExecution)) {
          setDateError(lang === 'el' ? "Παρακαλώ εισάγετε έγκυρη ημερομηνία (ΗΗ-ΜΜ-ΕΕΕΕ)" : "Please enter a valid date (DD-MM-YYYY)");
          return;
        }
        finalLastExecution = parseDate(uiLastExecution);
      }
    }

    onSave({ 
      ...formData, 
      deadline: finalDeadline, 
      lastExecution: finalLastExecution 
    } as Task);
  };

  const handleSaveNewSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDirective.title) {
      const d: Directive = {
        id: `DIR-${Date.now()}`,
        title: newDirective.title || '',
        description: newDirective.description || '',
        checkpoints: typeof newDirective.checkpoints === 'string' 
          ? (newDirective.checkpoints as string).split(',').map(s => s.trim()).filter(Boolean)
          : (newDirective.checkpoints || []),
        fileData: newDirective.fileData,
        fileName: newDirective.fileName
      };
      onSaveDirective(d);
      setFormData({ ...formData, source: d.id });
      setShowDirectiveForm(false);
      setNewDirective({ title: '', description: '', checkpoints: [], fileData: '', fileName: '' });
    }
  };

  const handleInternalDelete = async () => {
    if (editingTask && onDeleteTask) {
      await onDeleteTask(editingTask.id);
    }
  };

  const inputClasses = "w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-bold focus:ring-4 focus:ring-brand/10 focus:border-brand outline-none transition-all placeholder-slate-400 shadow-sm caret-brand block text-sm";
  const disabledClasses = "disabled:bg-slate-50 disabled:text-slate-400 disabled:border-slate-50 disabled:cursor-not-allowed";
  const labelClasses = "block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1";

  return (
    <div className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-6 z-[100] overflow-y-auto backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-[0_32px_80px_-12px_rgba(0,0,0,0.4)] w-full max-w-xl my-auto overflow-hidden animate-in zoom-in-95 duration-400 border border-white/40">
        <div className="px-8 py-6 border-b-2 border-brand-dark flex justify-between items-center bg-brand relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-white/5 skew-y-6 translate-y-6 pointer-events-none"></div>
          <h2 className="text-xl font-black text-white uppercase tracking-tighter relative z-10">
            {editingTask ? (isUser && currentUser?.id === editingTask.responsible ? t('updateExecution') : t('editTask')) : t('registerNew')}
          </h2>
          <div className="flex items-center space-x-3 relative z-10">
             {editingTask && canDelete && (
                <button 
                  type="button"
                  onClick={handleInternalDelete}
                  className="bg-red-500/20 p-2 rounded-xl text-red-100 hover:bg-red-500 transition-all active:scale-90 border border-red-400/30"
                  title={t('delete')}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
             )}
             <button onClick={onCancel} className="bg-white/10 p-2 rounded-xl text-white hover:bg-white/30 transition-all active:scale-90 border border-white/5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {showDirectiveForm && canAddSource ? (
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 animate-in slide-in-from-top-2 duration-400">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[10px] font-black text-brand uppercase tracking-widest">{t('addNewSource')}</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className={labelClasses}>{t('sourceTitle')}</label>
                  <input
                    required
                    className={inputClasses}
                    value={newDirective.title}
                    onChange={e => setNewDirective({ ...newDirective, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClasses}>{t('sourceDescription')}</label>
                  <textarea
                    className={`${inputClasses} min-h-[60px] text-xs`}
                    value={newDirective.description}
                    onChange={e => setNewDirective({ ...newDirective, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClasses}>{t('sourceFile')}</label>
                  <input
                    type="file"
                    id="directive-file-upload"
                    className="hidden"
                    onChange={handleSourceFileChange}
                  />
                  <label 
                    htmlFor="directive-file-upload" 
                    className="w-full flex items-center justify-center p-4 rounded-xl border border-dashed border-slate-300 bg-white text-slate-400 font-black uppercase tracking-widest text-[9px] hover:border-brand hover:text-brand transition-all cursor-pointer group"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    {newDirective.fileName ? `${t('fileUploaded')}: ${newDirective.fileName}` : t('attachFile')}
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDirectiveForm(false)}
                    className="flex-1 py-3 bg-slate-200 text-slate-600 font-black rounded-xl hover:bg-slate-300 transition-all uppercase tracking-widest text-[10px]"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNewSource}
                    className="flex-[2] py-3 bg-slate-900 text-white font-black rounded-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-[10px] shadow-lg"
                  >
                    {t('saveSource')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {isSystemRoot && activeCompanyId === SYSTEM_COMPANY_ID && (
                <div>
                  <label className={labelClasses}>{t('companies')}</label>
                  <select
                    required
                    className={inputClasses}
                    value={formData.companyId}
                    onChange={e => setFormData({ ...formData, companyId: e.target.value })}
                  >
                    <option value="" disabled>Select Company Context</option>
                    {companies.filter(c => c.id !== SYSTEM_COMPANY_ID).map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={labelClasses}>{t('subjectLabel')}</label>
                <div className="flex gap-2">
                  <input
                    required
                    disabled={!canEditRules}
                    className={`${inputClasses} ${disabledClasses} flex-1`}
                    value={formData.subject}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                    placeholder={t('subjectPlaceholder')}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, isPrivate: !formData.isPrivate})}
                    className={`px-4 rounded-xl border transition-all flex items-center justify-center ${formData.isPrivate ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}
                    title={t('visibility')}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={formData.isPrivate ? "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" : "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"} /></svg>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex justify-between items-center mb-1.5 ml-1">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{t('instructionSource')}</label>
                    {canAddSource && (
                      <button 
                        type="button"
                        onClick={() => setShowDirectiveForm(true)}
                        className="text-[8px] text-brand font-black uppercase tracking-widest hover:underline"
                      >
                        + {lang === 'el' ? 'ΝΕΑ' : 'NEW'}
                      </button>
                    )}
                  </div>
                  <select
                    disabled={!canEditRules}
                    className={`${inputClasses} ${disabledClasses}`}
                    value={formData.source}
                    onChange={e => setFormData({ ...formData, source: e.target.value })}
                  >
                    <option value="" disabled>{lang === 'el' ? 'Επιλογή Πηγής' : 'Choose Source'}</option>
                    {directives.map(d => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>{t('responsiblePerson')}</label>
                  <select
                    disabled={!canReassign}
                    className={`${inputClasses} ${disabledClasses}`}
                    value={formData.responsible}
                    onChange={e => setFormData({ ...formData, responsible: e.target.value })}
                  >
                    <option value="" disabled>{lang === 'el' ? 'Ανάθεση' : 'Assignee'}</option>
                    {availableResponsibleUsers.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelClasses}>{t('taskType')}</label>
                  <select
                    disabled={!canEditRules}
                    className={`${inputClasses} ${disabledClasses}`}
                    value={formData.type}
                    onChange={e => {
                      setFormData({ ...formData, type: e.target.value as TaskType });
                      setDateError(null);
                    }}
                  >
                    <option value={TaskType.ONE_TIME}>{t('oneTime')}</option>
                    <option value={TaskType.REPEATING}>{t('repeating')}</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>{t('status')}</label>
                  <select
                    disabled={!canEditStatus}
                    className={`${inputClasses} ${disabledClasses}`}
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                  >
                    <option value={TaskStatus.PENDING}>{t('pending')}</option>
                    <option value={TaskStatus.COMPLETED}>{t('completed')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClasses}>{formData.type === TaskType.ONE_TIME ? t('deadline') : t('lastExecution')}</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    disabled={!canEditRules && formData.type === TaskType.ONE_TIME}
                    className={`${inputClasses} ${!canEditRules && formData.type === TaskType.ONE_TIME ? disabledClasses : ''} ${dateError ? 'border-red-500' : ''}`}
                    placeholder="ΗΗ-ΜΜ-ΕΕΕΕ"
                    value={formData.type === TaskType.ONE_TIME ? uiDeadline : uiLastExecution}
                    onChange={e => {
                      const val = e.target.value;
                      if (formData.type === TaskType.ONE_TIME) setUiDeadline(val);
                      else setUiLastExecution(val);
                      setDateError(null);
                    }}
                  />
                  <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none opacity-40">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                </div>
                {dateError && <p className="text-[10px] text-red-500 font-bold mt-1 ml-1">{dateError}</p>}
                <p className="text-[8px] text-slate-400 mt-1 ml-1 uppercase font-black tracking-widest">{lang === 'el' ? 'Μορφή: Ημέρα-Μήνας-Έτος (π.χ. 25-12-2024)' : 'Format: Day-Month-Year (e.g. 25-12-2024)'}</p>
              </div>

              {formData.type === TaskType.REPEATING && (
                <div className="animate-in slide-in-from-top-1 duration-300">
                  <label className={labelClasses}>{t('interval')}</label>
                  <input
                    type="number"
                    required
                    disabled={!canEditRules}
                    className={`${inputClasses} ${disabledClasses}`}
                    value={formData.intervalDays}
                    onChange={e => setFormData({ ...formData, intervalDays: parseInt(e.target.value) })}
                  />
                </div>
              )}

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 shadow-inner">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">{t('proofOfExecution')}</label>
                <div className="relative">
                  <input
                    type="file"
                    id="task-file-upload"
                    className="hidden"
                    onChange={handleTaskFileChange}
                  />
                  <label 
                    htmlFor="task-file-upload" 
                    className="w-full flex items-center justify-center p-6 rounded-xl border border-dashed border-slate-300 bg-white text-slate-400 font-black uppercase tracking-widest text-[9px] hover:border-brand hover:text-brand transition-all cursor-pointer group"
                  >
                    <svg className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    {formData.fileName ? `${t('fileUploaded')}: ${formData.fileName}` : t('attachFile')}
                  </label>
                </div>
                {formData.fileData && (
                   <button 
                     type="button" 
                     onClick={() => {
                        const link = document.createElement('a');
                        link.href = formData.fileData!;
                        link.download = formData.fileName || 'file';
                        link.click();
                     }}
                     className="mt-2 text-[8px] font-black text-brand uppercase tracking-widest hover:underline"
                   >
                     {t('openFile')}
                   </button>
                )}
              </div>

              <div>
                <label className={labelClasses}>{t('commentsLabel')}</label>
                <textarea
                  className={`${inputClasses} min-h-[100px] resize-none text-xs`}
                  value={formData.comments}
                  onChange={e => setFormData({ ...formData, comments: e.target.value })}
                  placeholder={t('commentsPlaceholder')}
                />
              </div>

              <div className="pt-4 flex gap-4">
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex-1 px-6 py-3.5 bg-slate-100 text-slate-500 font-black rounded-xl hover:bg-slate-200 transition-all uppercase tracking-widest text-[10px]"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3.5 bg-brand text-white font-black rounded-xl hover:bg-brand-dark shadow-xl shadow-brand/20 transition-all uppercase tracking-widest text-[10px]"
                >
                  {t('saveTask')}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default TaskForm;
