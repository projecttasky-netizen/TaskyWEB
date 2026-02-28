
import React, { useState } from 'react';
import { useTranslation } from '../App';
import { SYSTEM_ROOT_ID } from '../constants';

interface SupportModalProps {
  onClose: () => void;
}

const SupportModal: React.FC<SupportModalProps> = ({ onClose }) => {
  const { t, onSendMessage } = useTranslation();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    onSendMessage({
      receiverId: SYSTEM_ROOT_ID,
      content: description,
      subject: subject,
      isSupport: true
    });
    
    onClose();
  };

  const labelClasses = "block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1";
  const inputClasses = "w-full px-4 py-4 rounded-2xl border-2 border-slate-100 bg-white text-slate-900 font-bold focus:ring-2 focus:ring-orange-600 outline-none transition-all placeholder-slate-300 shadow-sm";

  return (
    <div className="fixed inset-0 bg-slate-950/80 flex items-center justify-center p-4 z-50 backdrop-blur-xl">
      <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
        <div className="bg-orange-600 p-8 text-white text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-10 -mt-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <h2 className="text-2xl font-black uppercase tracking-tighter relative z-10">{t('technicalSupport')}</h2>
          <p className="text-orange-100 text-[10px] font-black uppercase tracking-widest opacity-80 mt-1 relative z-10">{t('supportFormTitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-6">
          <div>
            <label className={labelClasses}>{t('problemSubject')}</label>
            <input
              required
              className={inputClasses}
              placeholder="e.g. Login issues, Task error..."
              value={subject}
              onChange={e => setSubject(e.target.value)}
            />
          </div>

          <div>
            <label className={labelClasses}>{t('problemDescription')}</label>
            <textarea
              required
              rows={4}
              className={`${inputClasses} resize-none`}
              placeholder={t('problemDescription')}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 transition-all uppercase tracking-widest text-[10px]"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 py-4 bg-orange-600 text-white font-black rounded-2xl shadow-xl shadow-orange-600/20 hover:bg-orange-700 transition-all uppercase tracking-widest text-[10px]"
            >
              {t('sendRequest')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SupportModal;
