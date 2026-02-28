
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation } from '../App';
import { AppUser, Message, UserRole } from '../types';
import { SYSTEM_ROOT_ID } from '../constants';

const MessagingCenter: React.FC = () => {
  const { t, currentUser, users, messages, onSendMessage, activeCompanyId } = useTranslation();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [pendingFile, setPendingFile] = useState<{data: string, name: string} | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isElias = currentUser?.id === SYSTEM_ROOT_ID;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, selectedChatId]);

  // Elias (System Root) Visibility: Sees everything
  const conversationGroups = useMemo(() => {
    if (!isElias) return [];
    
    // Group all messages between any two users (Audit Mode)
    const groups: Record<string, Message[]> = {};
    messages.forEach(m => {
      // Create a unique key for the pair of users
      const pair = [m.senderId, m.receiverId].sort().join('--');
      if (!groups[pair]) groups[pair] = [];
      groups[pair].push(m);
    });
    
    return Object.entries(groups).map(([id, msgs]) => ({ id, msgs }));
  }, [messages, isElias]);

  // Regular User Visibility: Only their own chats
  const userThreads = useMemo(() => {
    if (isElias) return [];
    
    const threads: Record<string, Message[]> = {};
    messages.forEach(m => {
      if (m.senderId === currentUser?.id || m.receiverId === currentUser?.id) {
        const otherId = m.senderId === currentUser?.id ? m.receiverId : m.senderId;
        if (!threads[otherId]) threads[otherId] = [];
        threads[otherId].push(m);
      }
    });
    return Object.entries(threads).map(([id, msgs]) => ({ id, msgs }));
  }, [messages, currentUser, isElias]);

  // Potential Chat Partners for regular users within their company
  const colleagues = useMemo(() => {
    return users.filter(u => 
      u.companyIds.includes(activeCompanyId) && 
      u.id !== currentUser?.id && 
      u.id !== SYSTEM_ROOT_ID &&
      !u.isHidden
    );
  }, [users, currentUser, activeCompanyId]);

  const currentChatMessages = useMemo(() => {
    if (!selectedChatId) return [];
    
    return messages.filter(m => {
      const pair = [m.senderId, m.receiverId].sort().join('--');
      
      // If Elias is auditing a specific thread
      if (isElias && selectedChatId.includes('--')) {
        return pair === selectedChatId;
      }
      
      // If someone is chatting with a single person (Elias included)
      if (selectedChatId.includes('--')) return false; // Safety
      
      return (m.senderId === currentUser?.id && m.receiverId === selectedChatId) || 
             (m.senderId === selectedChatId && m.receiverId === currentUser?.id);
             
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [messages, selectedChatId, currentUser, isElias]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPendingFile({
          data: reader.result as string,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!messageText.trim() && !pendingFile) || !selectedChatId) return;
    
    let targetId = selectedChatId;
    if (isElias && selectedChatId.includes('--')) {
       const msgs = currentChatMessages;
       if (msgs.length > 0) targetId = msgs[msgs.length - 1].senderId;
    }
    
    onSendMessage({
      receiverId: targetId,
      content: messageText || (pendingFile ? `Sent a file: ${pendingFile.name}` : ''),
      isSupport: targetId === SYSTEM_ROOT_ID || isElias,
      fileData: pendingFile?.data,
      fileName: pendingFile?.name
    });
    setMessageText('');
    setPendingFile(null);
  };

  const getParticipantName = (id: string) => {
    if (id === SYSTEM_ROOT_ID) return t('technician');
    const u = users.find(user => user.id === id);
    return u ? u.name : 'Unknown User';
  };

  const handleDownload = (msg: Message) => {
    if (msg.fileData) {
      const link = document.createElement('a');
      link.href = msg.fileData;
      link.download = msg.fileName || 'file';
      link.click();
    }
  };

  return (
    <div className="flex bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 h-[700px] animate-in fade-in duration-500">
      {/* Sidebar */}
      <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/50">
        <div className="p-8 border-b border-slate-100 bg-blue-950">
          <h2 className="text-white font-black uppercase tracking-[0.2em] text-[10px]">
            {isElias ? t('allConversations') : t('messages')}
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
          {isElias ? (
            <>
              <div className="px-4 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('supportTickets')}</div>
              {conversationGroups
                .filter(g => g.id.includes(SYSTEM_ROOT_ID))
                .map(group => {
                   const otherId = group.id.split('--').find(id => id !== SYSTEM_ROOT_ID) || '';
                   const lastMsg = group.msgs[group.msgs.length - 1];
                   return (
                    <button
                      key={group.id}
                      onClick={() => setSelectedChatId(otherId)}
                      className={`w-full text-left p-5 rounded-3xl transition-all ${selectedChatId === otherId ? 'bg-orange-600 text-white shadow-xl' : 'bg-orange-50 hover:bg-orange-100 border border-orange-200'}`}
                    >
                      <div className="font-black text-[10px] uppercase tracking-widest">{getParticipantName(otherId)}</div>
                      <div className={`text-[9px] mt-1 truncate ${selectedChatId === otherId ? 'text-white/60' : 'text-orange-600/60'}`}>{lastMsg.content}</div>
                    </button>
                   );
                })}
              
              <div className="px-4 py-2 mt-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Audit Mode (System-wide)</div>
              {conversationGroups
                .filter(g => !g.id.includes(SYSTEM_ROOT_ID))
                .map(group => {
                  const [p1, p2] = group.id.split('--');
                  const lastMsg = group.msgs[group.msgs.length - 1];
                  return (
                    <button
                      key={group.id}
                      onClick={() => setSelectedChatId(group.id)}
                      className={`w-full text-left p-5 rounded-3xl transition-all ${selectedChatId === group.id ? 'bg-blue-950 text-white shadow-xl translate-x-1' : 'bg-white hover:bg-slate-100 border border-slate-100'}`}
                    >
                      <div className="font-black text-[10px] uppercase truncate tracking-tight mb-1 opacity-80">
                        {getParticipantName(p1)} <span className="mx-1 text-black/20">×</span> {getParticipantName(p2)}
                      </div>
                      <div className={`text-xs truncate font-bold ${selectedChatId === group.id ? 'text-white' : 'text-slate-600'}`}>{lastMsg.content}</div>
                    </button>
                  );
                })}
            </>
          ) : (
            <>
              <button
                onClick={() => setSelectedChatId(SYSTEM_ROOT_ID)}
                className={`w-full text-left p-5 rounded-3xl transition-all mb-4 ${selectedChatId === SYSTEM_ROOT_ID ? 'bg-orange-600 text-white shadow-xl' : 'bg-blue-50 hover:bg-blue-100 border border-blue-200'}`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-orange-600 font-black text-xs">T</div>
                  <div className="flex-1">
                    <div className="font-black text-[10px] uppercase tracking-widest">{t('technicalSupport')}</div>
                    <div className={`text-[9px] font-bold ${selectedChatId === SYSTEM_ROOT_ID ? 'text-white/60' : 'text-blue-600/60'}`}>Direct Channel</div>
                  </div>
                </div>
              </button>
              
              <div className="px-4 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Team Chat</div>
              {colleagues.map(participant => (
                <button
                  key={participant.id}
                  onClick={() => setSelectedChatId(participant.id)}
                  className={`w-full text-left p-5 rounded-3xl transition-all ${selectedChatId === participant.id ? 'bg-brand text-white shadow-xl translate-x-1' : 'bg-white hover:bg-slate-50 border border-slate-100 shadow-sm'}`}
                >
                  <div className="font-black text-sm tracking-tight mb-0.5">{participant.name}</div>
                  <div className={`text-[9px] uppercase font-black tracking-widest ${selectedChatId === participant.id ? 'text-white/50' : 'text-slate-400'}`}>{participant.department}</div>
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedChatId ? (
          <>
            <div className="p-8 border-b border-slate-100 flex items-center bg-slate-50/50">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg mr-4 shadow-lg ${isElias && !selectedChatId.includes('--') ? 'bg-orange-600' : (selectedChatId === SYSTEM_ROOT_ID ? 'bg-orange-600' : 'bg-brand')}`}>
                {isElias && selectedChatId.includes('--') ? 'A' : getParticipantName(selectedChatId.includes('--') ? '' : selectedChatId).charAt(0)}
              </div>
              <div>
                <h3 className="text-blue-950 font-black uppercase text-[11px] tracking-widest">
                  {isElias && selectedChatId.includes('--') ? 'System Audit View' : getParticipantName(selectedChatId)}
                </h3>
                {isElias && selectedChatId.includes('--') && (
                  <p className="text-[9px] text-slate-400 font-black uppercase mt-1">Audit Mode: Communication between {selectedChatId.split('--').map(id => getParticipantName(id)).join(' and ')}</p>
                )}
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/20 custom-scrollbar">
              {currentChatMessages.map((msg) => {
                const isMine = msg.senderId === currentUser?.id;
                const senderName = getParticipantName(msg.senderId);
                return (
                  <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[75%] p-5 rounded-[2rem] text-sm font-semibold shadow-sm border ${
                      isMine 
                        ? 'bg-brand text-white border-brand-dark rounded-tr-none' 
                        : 'bg-white text-slate-800 border-slate-100 rounded-tl-none'
                    }`}>
                      {isElias && selectedChatId.includes('--') && (
                        <div className={`text-[8px] font-black uppercase tracking-widest mb-1 ${isMine ? 'text-white/60' : 'text-brand'}`}>
                          {senderName}
                        </div>
                      )}
                      
                      {msg.fileData && (
                        <div className={`mb-3 p-3 rounded-xl border flex items-center justify-between ${isMine ? 'bg-white/10 border-white/20' : 'bg-slate-50 border-slate-200'}`}>
                           <div className="flex items-center space-x-3 overflow-hidden">
                             <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                             <span className="text-[10px] font-black uppercase truncate tracking-widest">{msg.fileName}</span>
                           </div>
                           <button 
                             onClick={() => handleDownload(msg)}
                             className={`ml-3 p-2 rounded-lg transition-colors ${isMine ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-200 text-brand'}`}
                           >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                           </button>
                        </div>
                      )}

                      <p className="leading-relaxed">{msg.content}</p>
                      
                      <div className={`text-[9px] mt-3 font-black uppercase tracking-widest ${isMine ? 'text-white/40' : 'text-slate-400'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                    </div>
                  </div>
                );
              })}
              {currentChatMessages.length === 0 && (
                <div className="flex-1 flex items-center justify-center text-slate-300">
                  <p className="text-[10px] font-black uppercase tracking-[0.4em]">No messages in this thread.</p>
                </div>
              )}
            </div>

            <div className="p-8 border-t border-slate-100 bg-white">
              {pendingFile && (
                <div className="mb-4 p-3 bg-brand/5 border border-brand/10 rounded-xl flex items-center justify-between animate-in slide-in-from-bottom-2">
                   <div className="flex items-center space-x-3">
                     <div className="w-8 h-8 bg-brand text-white rounded-lg flex items-center justify-center">
                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                     </div>
                     <span className="text-[10px] font-black text-brand uppercase tracking-widest truncate">{pendingFile.name}</span>
                   </div>
                   <button onClick={() => setPendingFile(null)} className="text-slate-400 hover:text-red-500">
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                   </button>
                </div>
              )}
              <form onSubmit={handleSend} className="flex gap-4">
                <div className="relative flex-1">
                  <input
                    className="w-full pl-8 pr-16 py-5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:outline-none focus:ring-4 focus:ring-brand/10 focus:border-brand font-bold text-slate-900 text-sm transition-all caret-[#ea580c]"
                    placeholder={t('typeMessage')}
                    value={messageText}
                    onChange={e => setMessageText(e.target.value)}
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                    <input
                      type="file"
                      id="msg-file-input"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <label 
                      htmlFor="msg-file-input"
                      className="p-2 text-slate-400 hover:text-brand cursor-pointer transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                    </label>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={!messageText.trim() && !pendingFile}
                  className="bg-brand text-white px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-brand/20 hover:bg-brand-dark transition-all disabled:opacity-50"
                >
                  {t('sendMessage')}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 text-slate-300">
             <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
             </div>
             <p className="text-[10px] font-black uppercase tracking-[0.8em] opacity-30">{t('selectUser')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagingCenter;
