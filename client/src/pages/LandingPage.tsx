import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Users2,
  Zap,
  ShieldCheck,
  Download,
  ArrowRight,
  Pencil,
  Palette,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#fdfbf7] flex flex-col text-slate-800">
      {/* Navbar */}
      <nav className="max-w-7xl mx-auto w-full px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
            <Pencil className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight font-sans text-slate-900">
            Scali<span className="text-emerald-600">draw</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md transition-all active:scale-95"
            >
              Go to Dashboard
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
              >
                Log In
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all active:scale-95"
              >
                Sign Up Free
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 pt-10 pb-20 max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-6 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          Real-Time Collaborative Hand-Drawn Whiteboard
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6">
          Sketch ideas together <br />
          with <span className="font-hand text-emerald-600 italic">hand-drawn charm.</span>
        </h1>

        <p className="text-lg sm:text-xl text-slate-600 max-w-2xl font-normal mb-10 leading-relaxed">
          Scalidraw brings sketch-style diagrams, architecture designs, and freehand creativity to your team in real time. Fast, infinite, and beautifully intuitive.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
            className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-xl shadow-emerald-600/25 transition-all active:scale-95"
          >
            Start Drawing Now
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
            className="px-7 py-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-base shadow-sm transition-all"
          >
            Explore Dashboard
          </button>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 w-full text-left">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Users2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Multi-User Collaboration</h3>
            <p className="text-sm text-slate-600">
              See collaborator cursors, live element updates, and communicate with integrated room chat in real time.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Palette className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Hand-Drawn Vector Engine</h3>
            <p className="text-sm text-slate-600">
              Powered by Rough.js and HTML5 Canvas, giving rectangles, diamonds, arrows, and freehand sketches organic aesthetics.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Instant Exports & Auto-Save</h3>
            <p className="text-sm text-slate-600">
              Export high-resolution PNG, SVG, or PDF files. Automatic debounced cloud saving keeps your diagrams safe.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © 2026 Scalidraw. Open and collaborative hand-drawn whiteboard platform.
      </footer>
    </div>
  );
};
