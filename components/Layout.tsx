
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  onBack?: () => void;
  onLogout?: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, title, onBack, onLogout }) => {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center p-4 pb-24 md:p-8">
      <div className="w-full max-w-md">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <button 
                onClick={onBack}
                className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors text-black"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <h1 className="text-2xl font-bold text-black">{title || "QuizWise"}</h1>
          </div>
          <div className="flex items-center gap-2">
            {onLogout && (
              <button onClick={onLogout} className="text-xs font-bold text-rose-600 hover:underline px-2">Déconnexion</button>
            )}
            <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
              QW
            </div>
          </div>
        </header>
        <main>
          {children}
        </main>
      </div>
    </div>
  );
};
