
import React, { useState } from 'react';
import { Company } from '../types';
import { useTranslation } from '../App';
import { extractDominantColor } from '../services/colorService';
import { SYSTEM_ROOT_ID, SYSTEM_COMPANY_ID } from '../constants';

interface CompanyManagementProps {
  companies: Company[];
  onSave: (company: Company) => void;
}

const CompanyManagement: React.FC<CompanyManagementProps> = ({ companies, onSave }) => {
  const { t, currentUser, onDeleteCompany, onSwitchCompany, setView } = useTranslation();
  const [showForm, setShowForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | undefined>();
  const [formData, setFormData] = useState<Partial<Company>>({});
  const [isProcessing, setIsProcessing] = useState(false);

  const isSystemRoot = currentUser?.id === SYSTEM_ROOT_ID;

  const handleEdit = (company: Company) => {
    if (!isSystemRoot) return;
    setEditingCompany(company);
    setFormData(company);
    setShowForm(true);
  };

  const handleAddNew = () => {
    if (!isSystemRoot) return;
    setEditingCompany(undefined);
    setFormData({
      id: `comp-${Math.floor(Math.random() * 9000) + 1000}`,
      name: '',
      logo: ''
    });
    setShowForm(true);
  };

  const handleAccess = (id: string) => {
    onSwitchCompany(id);
    setView('tasks'); // Immediate jump to tasks
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && isSystemRoot) {
      setIsProcessing(true);
      let brandColor = formData.primaryColor;
      if (formData.logo && formData.logo !== editingCompany?.logo) {
        brandColor = await extractDominantColor(formData.logo);
      }
      
      onSave({ ...formData, primaryColor: brandColor } as Company);
      setIsProcessing(false);
      setShowForm(false);
    }
  };

  const handleDelete = (company: Company) => {
    if (!isSystemRoot || company.id === SYSTEM_COMPANY_ID) return;
    if (window.confirm(t('confirmDeleteCompany'))) {
      onDeleteCompany(company.id);
    }
  };

  const inputClasses = "w-full px-4 py-4 rounded-2xl border-2 border-slate-200 !bg-white !text-slate-950 font-black focus:ring-4 focus:ring-brand/20 focus:border-brand outline-none transition-all placeholder-slate-400 shadow-sm block";
  const labelClasses = "block text-[11px] font-black text-slate-800 uppercase tracking-widest mb-2 ml-1";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center bg-blue-950 p-6 rounded-3xl shadow-xl shadow-blue-950/20">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">{t('companies')}</h2>
          <p className="text-[10px] text-brand font-black uppercase tracking-[0.3em] mt-1">
            {isSystemRoot ? 'Tenant Control Center' : 'Workspace Directory'}
          </p>
        </div>
        {isSystemRoot && (
          <button
            onClick={handleAddNew}
            className="bg-brand text-white px-8 py-4 rounded-2xl shadow-xl hover:bg-brand-dark hover:-translate-y-1 transition-all flex items-center font-black uppercase tracking-widest text-xs"
          >
            <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            {t('addCompany')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {companies.map(company => (
          <div 
            key={company.id} 
            className="bg-white p-6 rounded-[2rem] border-2 border-slate-50 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all group flex flex-col justify-between"
            style={{ borderColor: company.primaryColor ? `${company.primaryColor}15` : undefined }}
          >
            <div className="flex items-center space-x-5 mb-8">
              <div 
                className="w-20 h-20 bg-slate-50 rounded-3xl overflow-hidden flex items-center justify-center border-2 border-slate-50 p-2 shadow-inner"
              >
                {company.logo ? (
                  <img src={company.logo} alt={company.name} className="w-full h-full object-contain rounded-2xl" />
                ) : (
                  <span className="text-3xl font-black text-blue-900/10 italic">{company.name.charAt(0)}</span>
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                <h3 className="text-xl font-black text-blue-950 tracking-tighter truncate leading-tight uppercase">{company.name}</h3>
                <div className="flex items-center mt-1">
                   <div 
                    className="w-2.5 h-2.5 rounded-full mr-2 shadow-sm" 
                    style={{ backgroundColor: company.primaryColor || '#ea580c' }}
                   />
                   <p className="text-[10px] text-blue-900/30 uppercase font-black tracking-widest">ID: {company.id}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleAccess(company.id)}
                className="flex-1 h-12 flex items-center justify-center bg-blue-950 text-white rounded-2xl hover:bg-blue-900 transition-all font-black uppercase text-[10px] tracking-widest shadow-lg shadow-blue-950/20"
              >
                {t('accessCompany')}
              </button>
              {isSystemRoot && (
                <>
                  <button
                    onClick={() => handleEdit(company)}
                    className="w-12 h-12 flex items-center justify-center bg-slate-100 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all rounded-2xl"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  {company.id !== SYSTEM_COMPANY_ID && (
                    <button
                      onClick={() => handleDelete(company)}
                      className="w-12 h-12 flex items-center justify-center bg-red-50 text-red-400 hover:text-red-600 hover:bg-red-100 transition-all rounded-2xl shadow-sm hover:shadow-md"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {companies.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <p className="text-slate-400 font-black uppercase tracking-widest">{t('noCompaniesFound')}</p>
          </div>
        )}
      </div>

      {showForm && isSystemRoot && (
        <div className="fixed inset-0 bg-slate-950/80 flex items-center justify-center p-4 z-50 overflow-y-auto backdrop-blur-xl">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-md my-8 overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
            <div className="px-10 py-8 border-b-2 border-brand-dark flex justify-between items-center bg-brand">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                {editingCompany ? t('editCompany') : t('addCompany')}
              </h2>
              <button onClick={() => setShowForm(false)} className="bg-white/20 p-2 rounded-2xl text-white hover:bg-white/30 transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-10 space-y-8 !bg-white">
              <div>
                <label className={labelClasses}>{t('companyName')}</label>
                <input
                  required
                  className={inputClasses}
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Acme Corp"
                  style={{ backgroundColor: 'white', color: '#0f172a' }}
                />
              </div>
              <div>
                <label className={labelClasses}>{t('companyLogo')}</label>
                <input
                  placeholder="https://example.com/logo.png"
                  className={inputClasses}
                  value={formData.logo || ''}
                  onChange={e => setFormData({ ...formData, logo: e.target.value })}
                  style={{ backgroundColor: 'white', color: '#0f172a' }}
                />
                <p className="text-[10px] text-slate-400 mt-3 italic uppercase tracking-wider font-bold">Theme color will be extracted automatically.</p>
              </div>
              <div className="pt-6 flex gap-4">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-6 py-5 bg-slate-100 text-slate-700 font-black rounded-[1.5rem] hover:bg-slate-200 transition-all uppercase tracking-widest text-xs"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex-1 px-6 py-5 bg-brand text-white font-black rounded-[1.5rem] hover:bg-brand-dark shadow-2xl shadow-brand/30 transition-all flex items-center justify-center uppercase tracking-widest text-xs"
                >
                  {isProcessing ? (
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : t('saveCompany')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyManagement;
