
import React, { useState } from 'react';
import { AppUser, UserRole } from '../types';
import { useTranslation } from '../App';
import { SYSTEM_ROOT_ID, SYSTEM_COMPANY_ID } from '../constants';

interface UserFormProps {
  onSave: (user: AppUser) => void;
  onCancel: () => void;
  editingUser?: AppUser;
}

const UserForm: React.FC<UserFormProps> = ({ onSave, onCancel, editingUser }) => {
  const { t, currentUser, companies, activeCompanyId } = useTranslation();
  const isSystemRoot = currentUser?.id === SYSTEM_ROOT_ID;
  const isTopManager = currentUser?.role === UserRole.TOP_MANAGER;
  const isSupervisor = currentUser?.role === UserRole.SUPERVISOR;

  const [formData, setFormData] = useState<AppUser>(() => {
    if (editingUser) {
      return {
        ...editingUser,
        companyIds: editingUser.companyIds || [],
        department: editingUser.department || ''
      };
    }
    return {
      id: `usr-${Math.floor(Math.random() * 9000) + 1000}`,
      username: '',
      password: '',
      name: '',
      role: UserRole.USER,
      department: currentUser?.department || '',
      companyIds: [activeCompanyId],
      supervisorId: isSupervisor ? currentUser?.id : '' 
    };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.name || (!editingUser && !formData.password) || (formData.companyIds || []).length === 0) return;
    
    // Clean up empty strings to undefined so cleanData helper in App.tsx can remove them
    const dataToSave = { ...formData };
    if (!dataToSave.supervisorId) delete dataToSave.supervisorId;
    if (!dataToSave.password && editingUser) delete dataToSave.password;

    onSave(dataToSave);
  };

  const toggleCompany = (cid: string) => {
    setFormData(prev => {
      const currentIds = prev.companyIds || [];
      const exists = currentIds.includes(cid);
      if (exists) {
        return { ...prev, companyIds: currentIds.filter(id => id !== cid) };
      } else {
        return { ...prev, companyIds: [...currentIds, cid] };
      }
    });
  };

  const inputClasses = "w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-brand outline-none transition-all placeholder-slate-400 shadow-sm caret-[#ea580c]";
  const labelClasses = "block text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 ml-1";

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto backdrop-blur-md">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xl my-8 overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
        <div className="px-8 py-6 border-b border-brand-dark flex justify-between items-center bg-brand">
          <h2 className="text-xl font-black text-white uppercase tracking-tight">
            {editingUser ? t('editUser') : t('addUser')}
          </h2>
          <button onClick={onCancel} className="bg-white/10 p-2 rounded-xl text-white hover:bg-white/20 transition-all">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <label className={labelClasses}>{t('companies')} (Membership)</label>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-slate-50 rounded-2xl border border-slate-100 custom-scrollbar">
              {(companies || []).map(c => {
                const isSelected = (formData.companyIds || []).includes(c.id);
                const isSystem = c.id === SYSTEM_COMPANY_ID;
                if (isSystem && !isSystemRoot) return null;
                
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCompany(c.id)}
                    className={`flex items-center space-x-3 p-3 rounded-xl border transition-all text-left ${
                      isSelected ? 'bg-brand/10 border-brand text-brand font-black' : 'bg-white border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${isSelected ? 'bg-brand border-brand text-white' : 'bg-white border-slate-300'}`}>
                      {isSelected && <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                    </div>
                    <span className="text-[10px] uppercase truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelClasses}>{t('fullName')}</label>
              <input
                required
                className={inputClasses}
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Maria Papadou"
              />
            </div>
            <div>
              <label className={labelClasses}>{t('username')}</label>
              <input
                required
                className={inputClasses}
                value={formData.username || ''}
                onChange={e => setFormData({ ...formData, username: e.target.value })}
                placeholder="e.g. maria.p"
              />
            </div>
          </div>

          <div>
            <label className={labelClasses}>{t('password')}</label>
            <input
              type="password"
              required={!editingUser}
              className={inputClasses}
              value={formData.password || ''}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              placeholder={editingUser ? "Leave blank to keep same" : "••••••••"}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClasses}>{t('role')}</label>
              <select
                disabled={!isTopManager && !isSystemRoot}
                className={`${inputClasses} disabled:bg-slate-100 disabled:text-slate-500`}
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
              >
                <option value={UserRole.USER}>{UserRole.USER}</option>
                {(isTopManager || isSystemRoot) && (
                  <>
                    <option value={UserRole.SUPERVISOR}>{UserRole.SUPERVISOR}</option>
                    <option value={UserRole.TOP_MANAGER}>{UserRole.TOP_MANAGER}</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className={labelClasses}>{t('department')}</label>
              <input
                className={inputClasses}
                value={formData.department || ''}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                placeholder="Operations"
              />
            </div>
          </div>

          <div className="pt-4 flex gap-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-4 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition-all uppercase tracking-widest text-xs"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-4 bg-brand text-white font-black rounded-2xl hover:bg-brand-dark shadow-xl shadow-brand/30 transition-all uppercase tracking-widest text-xs"
            >
              {t('saveUser')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserForm;
