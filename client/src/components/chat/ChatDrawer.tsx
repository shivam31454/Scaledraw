import React, { useState, useRef, useEffect } from 'react';
import { X, Send, MessageSquare } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { getSocket } from '../../socket/socketClient';

interface ChatDrawerProps {
  roomCode: string;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({ roomCode }) => {
  const { isOpen, setIsOpen, messages } = useChatStore();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const socket = getSocket();
    socket.emit('chat:send', {
      roomCode,
      message: inputText.trim(),
    });

    setInputText('');
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-16 right-3 bottom-16 w-80 bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border border-slate-200/90 z-40 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          <h3 className="font-bold text-slate-800 text-sm">Room Chat</h3>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center px-4">
            <MessageSquare className="w-8 h-8 stroke-1 text-slate-300 mb-2" />
            <p>No messages yet.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Say hello to other participants in this room!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-1">
                <span
                  className="font-bold text-[11px]"
                  style={{ color: msg.senderColor || '#10b981' }}
                >
                  {msg.senderName}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="bg-slate-100/80 text-slate-800 rounded-2xl rounded-tl-sm px-3 py-1.5 break-words">
                {msg.message}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className="p-2 border-t border-slate-100 bg-white">
        <div className="flex items-center gap-1.5 bg-slate-100 rounded-2xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:bg-white border border-transparent focus-within:border-emerald-500 transition-all">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-30 disabled:hover:bg-emerald-600 text-white rounded-xl transition-all"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
