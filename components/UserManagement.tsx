
import React, { useState, useMemo } from 'react';
import { AppUser, UserRole } from '../types';
import { useTranslation } from '../App';
import UserForm from './UserForm';
import { SYSTEM_ROOT_ID, SYSTEM_COMPANY_ID } from '../constants';

interface UserManagementProps {
  onSaveUser: (user: AppUser) => void;
  onDeleteUser: (userId: string) => void;
}

const UserManagement: React.FC<UserManagementProps> = ({ onSaveUser, onDeleteUser }) => {
  const { t, users, currentUser, onImpersonate, companies, activeCompanyId } = useTranslation();
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | undefined>();

  const isSystemRoot = currentUser?.id === SYSTEM_ROOT_ID || currentUser?.role === UserRole.TOP_MANAGER;
  const isSupervisor = currentUser?.role === UserRole.SUPERVISOR;
  const isGlobalAdmin = currentUser?.id === SYSTEM_ROOT_ID && activeCompanyId === SYSTEM_COMPANY_ID;

  const visibleUsers = useMemo(() => {
    return (users || []).filter(u => {
      // Elias in System Context sees all
      if (isGlobalAdmin) return true;
      
      // Filter by the active company context
      const userCompanyIds = u.companyIds || [];
      if (!userCompanyIds.includes(activeCompanyId)) return false;
      if (u.id === currentUser?.id) return true;
      if (u.isHidden && u.id !== currentUser?.id) return false;
      return true;
    });
  }, [users, currentUser, isGlobalAdmin, activeCompanyId]);

  const handleEdit = (user: AppUser) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const handleAddNew = () => {
    setEditingUser(undefined);
    setShowForm(true);
  };

  const handleSave = (user: AppUser) => {
    onSaveUser(user);
    setShowForm(false);
  };

  const canImpersonate = (user: AppUser) => {
    if (user.id === currentUser?.id) return false;
    if (isSystemRoot) return true;
    if (isSupervisor && user.role === UserRole.USER && user.supervisorId === currentUser?.id) return true;
    return false;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center bg-slate-950 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-brand/10 rounded-full blur-[100px] group-hover:bg-brand/20 transition-all duration-1000"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">{t('userManagement')}</h2>
          <p className="text-[10px] text-brand font-black uppercase tracking-[0.3em] mt-1">
            {isGlobalAdmin ? "SYSTEM-WIDE PERSONNEL DIRECTORY" : "WORKSPACE PERSONNEL DIRECTORY"}
          </p>
        </div>
        <button
          onClick={handleAddNew}
          className="bg-brand text-white px-8 py-4 rounded-2xl shadow-xl hover:bg-brand-dark hover:-translate-y-1 transition-all flex items-center font-black uppercase tracking-widest text-xs relative z-10"
        >
          <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          {t('addUser')}
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('fullName')}</th>
                {isGlobalAdmin && <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('companies')}</th>}
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('username')}</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('role')}</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('department')}</th>
                <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50">
              {visibleUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-all">
                  <td className="px-8 py-6 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-sm mr-4 shadow-lg">
                        {user.name ? user.name.charAt(0) : '?'}
                      </div>
                      <div className={`text-sm font-black text-slate-900 tracking-tight ${user.isHidden ? 'opacity-40 italic' : ''}`}>
                        {user.name} {user.isHidden && '(Hidden)'}
                      </div>
                    </div>
                  </td>
                  {isGlobalAdmin && (
                    <td className="px-8 py-6 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {(user.companyIds || []).map(cid => (
                          <span key={cid} className="text-[8px] font-black uppercase bg-slate-100 px-2 py-0.5 rounded text-slate-500">
                            {companies.find(c => c.id === cid)?.name || cid}
                          </span>
                        ))}
                      </div>
                    </td>
                  )}
                  <td className="px-8 py-6 whitespace-nowrap text-sm text-slate-500 font-bold">
                    {user.username}
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap">
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 ${
                      user.role === UserRole.TOP_MANAGER ? 'bg-orange-50 text-orange-700 border-orange-100' :
                      user.role === UserRole.SUPERVISOR ? 'bg-blue-50 text-blue-800 border-blue-100' :
                      'bg-slate-50 text-slate-600 border-slate-100'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap text-sm text-slate-500 font-bold">
                    {user.department}
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap text-right text-sm font-black space-x-5">
                    {canImpersonate(user) && (
                      <button
                        onClick={() => onImpersonate(user)}
                        title={t('loginAs')}
                        className="text-amber-600 hover:text-amber-700 uppercase text-[10px] tracking-widest transition-colors inline-flex items-center font-black"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                        {t('loginAs')}
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(user)}
                      className="text-slate-400 hover:text-brand uppercase text-[10px] tracking-widest transition-colors font-black"
                    >
                      {t('edit')}
                    </button>
                    {(isGlobalAdmin || currentUser?.role === UserRole.TOP_MANAGER) && user.id !== currentUser?.id && user.id !== SYSTEM_ROOT_ID && (
                      <button
                        onClick={() => onDeleteUser(user.id)}
                        className="text-red-500 hover:text-red-700 uppercase text-[10px] tracking-widest transition-colors font-black"
                      >
                        {t('deleteUser')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <UserForm
          onSave={handleSave}
          onCancel={() => setShowForm(false)}
          editingUser={editingUser}
        />
      )}
    </div>
  );
};

export default UserManagement;
