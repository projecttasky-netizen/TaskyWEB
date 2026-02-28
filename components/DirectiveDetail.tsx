
import React from 'react';
import { Directive } from '../types';
import { useTranslation } from '../App';

interface DirectiveDetailProps {
  directive: Directive;
  onClose: () => void;
}

const DirectiveDetail: React.FC<DirectiveDetailProps> = ({ directive, onClose }) => {
  const { t } = useTranslation();

  const handleOpenFile = () => {
    if (directive.fileData) {
      const link = document.createElement('a');
      link.href = directive.fileData;
      link.download = directive.fileName || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="fixed inset-0 bg-blue-950/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
        <div className="bg-blue-900 p-8 text-white">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-orange-500 text-[10px] font-bold tracking-widest uppercase mb-1 block">{t('directiveResource')}</span>
              <h2 className="text-3xl font-extrabold tracking-tight">{directive.title}</h2>
              <p className="mt-2 text-blue-100 font-medium">{directive.description}</p>
            </div>
            <button onClick={onClose} className="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-colors border border-white/10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        
        <div className="p-8">
          {directive.fileData && (
            <div className="mb-8 p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-brand/10 text-brand rounded-xl flex items-center justify-center mr-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{t('attachFile')}</p>
                  <p className="text-sm font-bold text-slate-700 truncate max-w-[200px]">{directive.fileName}</p>
                </div>
              </div>
              <button 
                onClick={handleOpenFile}
                className="px-4 py-2 bg-brand text-white text-[10px] font-black uppercase rounded-xl hover:bg-brand-dark transition-all shadow-lg shadow-brand/20"
              >
                {t('openFile')}
              </button>
            </div>
          )}

          <h3 className="text-sm font-bold text-blue-950/50 uppercase tracking-widest mb-6 flex items-center">
            <svg className="w-5 h-5 mr-2 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {t('complianceChecklist')}
          </h3>
          <ul className="space-y-3">
            {(directive.checkpoints || []).map((cp, idx) => (
              <li key={idx} className="flex items-start bg-slate-50 p-4 rounded-xl border border-slate-100 group hover:border-orange-200 transition-colors">
                <span className="bg-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-orange-600 shadow-sm mr-4 mt-0.5 border border-orange-100 flex-shrink-0 group-hover:scale-110 transition-transform">
                  {idx + 1}
                </span>
                <span className="text-blue-950 font-medium leading-relaxed">{cp}</span>
              </li>
            ))}
          </ul>
          
          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
            <button
              onClick={onClose}
              className="px-8 py-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700 shadow-lg shadow-orange-100 transition-all font-bold tracking-tight uppercase text-sm"
            >
              {t('understood')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DirectiveDetail;
