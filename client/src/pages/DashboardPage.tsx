import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Pencil,
  Plus,
  LogIn,
  Search,
  SlidersHorizontal,
  Folder,
  Users2,
  Clock,
  Trash2,
  Edit2,
  LogOut,
  ExternalLink,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../services/api';
import { WhiteboardMetadata } from '../types';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [whiteboards, setWhiteboards] = useState<WhiteboardMetadata[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'mine' | 'shared'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'createdAt' | 'title'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [isLoading, setIsLoading] = useState(true);

  // Join Room Modal state
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  // Rename Modal state
  const [renamingBoard, setRenamingBoard] = useState<WhiteboardMetadata | null>(null);
  const [newTitle, setNewTitle] = useState('');

  const fetchWhiteboards = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/whiteboards', {
        params: {
          tab: activeTab,
          search: searchQuery,
          sortBy,
          order: sortOrder,
        },
      });
      setWhiteboards(res.data.whiteboards || []);
    } catch (err) {
      console.error('Failed to fetch whiteboards:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWhiteboards();
  }, [activeTab, searchQuery, sortBy, sortOrder]);

  const handleCreateBoard = async () => {
    try {
      const res = await api.post('/whiteboards', {
        title: 'Untitled Whiteboard',
        visibility: 'public',
      });
      const roomCode = res.data.whiteboard.roomCode;
      navigate(`/whiteboard/${roomCode}`);
    } catch (err) {
      console.error('Failed to create whiteboard:', err);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');

    let code = joinCodeInput.trim();
    if (!code) return;

    // Handle full URL pasted
    if (code.includes('/whiteboard/')) {
      code = code.split('/whiteboard/')[1].split('?')[0];
    }

    try {
      const res = await api.post(`/whiteboards/join/${code}`);
      setShowJoinModal(false);
      navigate(`/whiteboard/${res.data.whiteboard.roomCode}`);
    } catch (err: any) {
      setJoinError(err.response?.data?.message || 'Room not found. Check the code.');
    }
  };

  const handleDeleteBoard = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this whiteboard?')) return;

    try {
      await api.delete(`/whiteboards/${id}`);
      setWhiteboards(whiteboards.filter((b) => b.id !== id));
    } catch (err) {
      console.error('Failed to delete whiteboard:', err);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingBoard || !newTitle.trim()) return;

    try {
      await api.patch(`/whiteboards/${renamingBoard.id}`, { title: newTitle.trim() });
      setWhiteboards(
        whiteboards.map((b) => (b.id === renamingBoard.id ? { ...b, title: newTitle.trim() } : b))
      );
      setRenamingBoard(null);
    } catch (err) {
      console.error('Failed to rename:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200/80 p-5 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
              <Pencil className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              Scali<span className="text-emerald-600">draw</span>
            </span>
          </div>

          {/* Navigation links */}
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('all')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
                activeTab === 'all'
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Folder className="w-4 h-4" />
              All Whiteboards
            </button>

            <button
              onClick={() => setActiveTab('mine')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
                activeTab === 'mine'
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Pencil className="w-4 h-4" />
              My Whiteboards
            </button>

            <button
              onClick={() => setActiveTab('shared')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-semibold text-xs transition-all ${
                activeTab === 'shared'
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Users2 className="w-4 h-4" />
              Shared with Me
            </button>
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full overflow-y-auto">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || 'Creator'} 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Create, sketch, and collaborate in real-time.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowJoinModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-sm transition-all active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5 text-slate-600" />
              Join Room
            </button>

            <button
              onClick={handleCreateBoard}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              New Whiteboard
            </button>
          </div>
        </div>

        {/* Search & Sort Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search whiteboards by name or room code..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none bg-white border border-slate-200 rounded-2xl pl-3 pr-8 py-2.5 text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-sm cursor-pointer"
              >
                <option value="updatedAt">Last Modified</option>
                <option value="createdAt">Date Created</option>
                <option value="title">Alphabetical (A-Z)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-2.5 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
              title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Whiteboards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm animate-pulse h-48" />
            ))}
          </div>
        ) : whiteboards.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Pencil className="w-8 h-8 stroke-1" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No whiteboards found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              {searchQuery
                ? 'No whiteboards matched your search query.'
                : 'Create your first collaborative whiteboard or join an existing room to get started!'}
            </p>
            <button
              onClick={handleCreateBoard}
              className="mt-5 flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              Create Whiteboard
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {whiteboards.map((b) => (
              <div
                key={b.id}
                onClick={() => navigate(`/whiteboard/${b.roomCode}`)}
                className="group bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-xl transition-all cursor-pointer p-5 flex flex-col justify-between"
              >
                {/* Thumbnail / Header */}
                <div>
                  <div className="h-28 rounded-2xl bg-[#fdfbf7] border border-slate-100 flex items-center justify-center relative overflow-hidden mb-4 canvas-grid-dots group-hover:scale-[1.02] transition-transform">
                    {b.thumbnail ? (
                      <img src={b.thumbnail} alt={b.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-slate-300">
                        <Pencil className="w-6 h-6 stroke-1 mb-1" />
                        <span className="text-[10px] font-hand font-bold">Scalidraw Canvas</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 group-hover:text-emerald-600 transition-colors truncate">
                        {b.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        #{b.roomCode}
                      </p>
                    </div>

                    {/* Actions Menu */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingBoard(b);
                          setNewTitle(b.title);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {b.ownerId === user?.id && (
                        <button
                          onClick={(e) => handleDeleteBoard(b.id, e)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Metadata */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(b.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1 font-medium text-slate-600">
                    <Users2 className="w-3.5 h-3.5 text-emerald-600" />
                    {b.collaboratorCount || 1}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Join Room Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <h3 className="font-bold text-slate-800 text-base mb-1">Join Whiteboard Room</h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter the unique room code or paste the shareable link.
            </p>

            {joinError && (
              <p className="text-xs text-rose-600 mb-3 bg-rose-50 p-2 rounded-xl border border-rose-200">
                {joinError}
              </p>
            )}

            <form onSubmit={handleJoinRoom} className="space-y-3">
              <input
                type="text"
                autoFocus
                required
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="e.g. scali-abc123"
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all"
                >
                  Join
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renamingBoard && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <h3 className="font-bold text-slate-800 text-base mb-1">Rename Whiteboard</h3>
            <p className="text-xs text-slate-500 mb-4">Choose a clear title for this whiteboard.</p>

            <form onSubmit={handleRenameSubmit} className="space-y-3">
              <input
                type="text"
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setRenamingBoard(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
