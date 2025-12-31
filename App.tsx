
import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { AppState, Level, QuestionType, Quiz, UserAnswer, EvaluationResult, Question, UserRole } from './types';
import { generateQuiz, evaluateAnswers } from './services/geminiService';

export default function App() {
  const [state, setState] = useState<AppState>(AppState.WELCOME);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Auth State
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Configuration State
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<Level>('Débutant');
  const [qType, setQType] = useState<QuestionType>('QCM');

  // Manual Creation State
  const [manualQuestions, setManualQuestions] = useState<Partial<Question>[]>([
    { id: '1', type: 'QCM', options: ['', '', '', ''], text: '', correctAnswer: '', explanation: '' }
  ]);

  // Quiz State
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [results, setResults] = useState<EvaluationResult[] | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    setState(AppState.HOME);
    setError(null);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !userRole) {
      setError("Veuillez remplir tous les champs et choisir un rôle.");
      return;
    }
    setState(AppState.HOME);
    setError(null);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Veuillez entrer un sujet.");
      return;
    }
    setError(null);
    setLoading(true);
    setState(AppState.GENERATING);
    
    try {
      const quiz = await generateQuiz(topic, level, qType);
      setCurrentQuiz(quiz);
      setUserAnswers([]);
      setResults(null);
      setState(AppState.TAKING_QUIZ);
    } catch (e: any) {
      setError(e.message || "Une erreur est survenue.");
      setState(AppState.QUIZ_CONFIG);
    } finally {
      setLoading(false);
    }
  };

  const addManualQuestion = () => {
    if (manualQuestions.length < 10) {
      setManualQuestions([
        ...manualQuestions,
        { id: Math.random().toString(), type: 'QCM', options: ['', '', '', ''], text: '', correctAnswer: '', explanation: '' }
      ]);
    } else {
      alert("Limite de 10 questions atteinte pour le MVP.");
    }
  };

  const removeManualQuestion = (id: string) => {
    if (manualQuestions.length > 1) {
      setManualQuestions(manualQuestions.filter(q => q.id !== id));
    }
  };

  const updateManualQuestion = (id: string, field: keyof Question, value: any) => {
    setManualQuestions(manualQuestions.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  const handleManualSubmit = () => {
    if (userRole !== 'Enseignant') {
      setError("Seuls les enseignants peuvent créer des quiz manuellement.");
      return;
    }
    if (!topic.trim()) {
      setError("Veuillez donner un titre à votre quiz.");
      return;
    }
    
    const isValid = manualQuestions.every(q => 
      q.text?.trim() !== '' && 
      q.correctAnswer?.trim() !== '' && 
      (q.type === 'Question ouverte' || (q.options?.every(o => o.trim() !== '')))
    );

    if (!isValid) {
      setError("Veuillez remplir tous les champs pour chaque question.");
      return;
    }

    const newQuiz: Quiz = {
      topic,
      level: 'Intermédiaire',
      questions: manualQuestions.map(q => {
        let options = q.options ? [...q.options] : undefined;
        if (options) options = options.sort(() => Math.random() - 0.5);
        return {
          ...q,
          id: q.id || Math.random().toString(),
          options,
          explanation: q.explanation || "Réponse correcte selon votre saisie."
        } as Question;
      })
    };

    setCurrentQuiz(newQuiz);
    setUserAnswers([]);
    setResults(null);
    setError(null);
    setState(AppState.TAKING_QUIZ);
  };

  const handleCorrection = async () => {
    if (!currentQuiz) return;
    setLoading(true);
    try {
      const evalResults = await evaluateAnswers(currentQuiz, userAnswers);
      setResults(evalResults);
      setState(AppState.RESULTS);
    } catch (e: any) {
      setError("Erreur lors de la correction.");
    } finally {
      setLoading(false);
    }
  };

  const resetToHome = () => {
    setState(AppState.HOME);
    setTopic('');
    setManualQuestions([{ id: '1', type: 'QCM', options: ['', '', '', ''], text: '', correctAnswer: '', explanation: '' }]);
    setCurrentQuiz(null);
    setResults(null);
    setError(null);
  };

  return (
    <>
      {state === AppState.WELCOME && (
        <Layout title="Bienvenue">
          <div className="text-center space-y-8 animate-fadeIn">
            <div className="w-24 h-24 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto text-4xl border border-emerald-100 shadow-sm">
              🎓
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-black text-black">QuizWise</h2>
              <p className="text-black/60 font-medium">L'apprentissage par l'erreur, simplifié.</p>
            </div>
            <div className="space-y-4">
              <button 
                onClick={() => { setState(AppState.LOGIN); setUserRole('Etudiant'); }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl shadow-lg transition-all active:scale-95"
              >
                Espace Étudiant
              </button>
              <button 
                onClick={() => { setState(AppState.LOGIN); setUserRole('Enseignant'); }}
                className="w-full bg-white border-2 border-emerald-600 text-emerald-600 font-bold py-4 rounded-2xl transition-all active:scale-95 hover:bg-emerald-50"
              >
                Espace Enseignant
              </button>
            </div>
          </div>
        </Layout>
      )}

      {state === AppState.LOGIN && (
        <Layout title="Connexion" onBack={() => setState(AppState.WELCOME)}>
          <form onSubmit={handleLogin} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-xl font-bold text-black text-center">Ravi de vous revoir !</h3>
            <div>
              <label className="block text-sm font-bold text-black mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-black" placeholder="votre@email.com" />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1">Mot de passe</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-black" placeholder="••••••••" />
            </div>
            <button type="button" onClick={() => setState(AppState.FORGOT_PASSWORD)} className="text-xs font-bold text-emerald-600 hover:underline">Mot de passe oublié ?</button>
            {error && <p className="text-rose-600 text-sm font-bold text-center">{error}</p>}
            <button type="submit" className="w-full bg-black text-white font-bold py-4 rounded-2xl shadow-lg transition-all active:scale-95">Se connecter</button>
            <p className="text-center text-sm font-medium">Pas de compte ? <button type="button" onClick={() => setState(AppState.SIGNUP)} className="text-emerald-600 font-bold hover:underline">S'inscrire</button></p>
          </form>
        </Layout>
      )}

      {state === AppState.SIGNUP && (
        <Layout title="Inscription" onBack={() => setState(AppState.LOGIN)}>
          <form onSubmit={handleSignup} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-xl font-bold text-black text-center">Créer un compte</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setUserRole('Etudiant')} className={`py-3 rounded-xl text-xs font-bold border-2 transition-all ${userRole === 'Etudiant' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-black'}`}>Étudiant</button>
              <button type="button" onClick={() => setUserRole('Enseignant')} className={`py-3 rounded-xl text-xs font-bold border-2 transition-all ${userRole === 'Enseignant' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-black'}`}>Enseignant</button>
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-black" placeholder="votre@email.com" />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1">Mot de passe</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-black" placeholder="••••••••" />
            </div>
            {error && <p className="text-rose-600 text-sm font-bold text-center">{error}</p>}
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg mt-4">S'inscrire</button>
          </form>
        </Layout>
      )}

      {state === AppState.FORGOT_PASSWORD && (
        <Layout title="Récupération" onBack={() => setState(AppState.LOGIN)}>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <p className="text-black/60 text-sm font-medium">Entrez votre email pour recevoir un lien de réinitialisation.</p>
            <input type="email" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-black" placeholder="votre@email.com" />
            <button onClick={() => { alert('Email envoyé !'); setState(AppState.LOGIN); }} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl">Envoyer</button>
          </div>
        </Layout>
      )}

      {state === AppState.HOME && (
        <Layout title="QuizWise" onLogout={() => setState(AppState.WELCOME)}>
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-center">
              <div className="flex justify-center mb-4">
                <span className="bg-emerald-100 text-emerald-700 text-xs font-black px-4 py-1 rounded-full uppercase tracking-widest">{userRole}</span>
              </div>
              <h2 className="text-2xl font-black text-black mb-8">Bonjour ! 👋</h2>
              
              <div className="space-y-4">
                <button 
                  onClick={() => setState(AppState.QUIZ_CONFIG)}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.381z" clipRule="evenodd" />
                  </svg>
                  Générer avec l'IA
                </button>
                
                {userRole === 'Enseignant' && (
                  <button 
                    onClick={() => { setState(AppState.MANUAL_CREATION); setTopic(''); }}
                    className="w-full bg-white border-2 border-slate-200 text-black font-bold py-4 px-6 rounded-2xl hover:border-emerald-400 transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                    Créer manuellement
                  </button>
                )}
                
                <button 
                  disabled
                  className="w-full bg-slate-50 text-slate-300 font-bold py-4 px-6 rounded-2xl cursor-not-allowed flex items-center justify-center gap-2"
                >
                  Historique (Bientôt)
                </button>
              </div>
            </div>
          </div>
        </Layout>
      )}

      {state === AppState.QUIZ_CONFIG && (
        <Layout title="Paramètres" onBack={() => setState(AppState.HOME)}>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
            <div>
              <label className="block text-sm font-bold text-black mb-2">Sujet du quiz</label>
              <input type="text" placeholder="Ex: Histoire de l'Art" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-black" value={topic} onChange={e => setTopic(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">Niveau</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Débutant', 'Intermédiaire', 'Avancé'] as Level[]).map(l => (
                  <button key={l} onClick={() => setLevel(l)} className={`py-3 rounded-xl text-sm font-bold transition-all ${level === l ? 'bg-emerald-600 text-white' : 'bg-slate-50 text-black'}`}>{l}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">Type</label>
              <div className="grid grid-cols-2 gap-2">
                {(['QCM', 'Question ouverte'] as QuestionType[]).map(t => (
                  <button key={t} onClick={() => setQType(t)} className={`py-3 rounded-xl text-sm font-bold transition-all ${qType === t ? 'bg-emerald-600 text-white' : 'bg-slate-50 text-black'}`}>{t}</button>
                ))}
              </div>
            </div>
            {error && <p className="text-rose-600 text-sm font-bold text-center">{error}</p>}
            <button onClick={handleGenerate} className="w-full bg-black text-white font-bold py-4 rounded-2xl shadow-lg">Générer le quiz</button>
          </div>
        </Layout>
      )}

      {state === AppState.MANUAL_CREATION && (
        <Layout title="Nouveau Quiz" onBack={() => setState(AppState.HOME)}>
          <div className="space-y-6 pb-32 animate-fadeIn">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
               <label className="block text-sm font-bold text-black mb-2">Titre du Quiz</label>
               <input 
                 type="text" 
                 className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-black outline-none focus:ring-2 focus:ring-emerald-500" 
                 value={topic} 
                 onChange={e => setTopic(e.target.value)} 
                 placeholder="Ex: Révision SVT - Chapitre 2" 
               />
            </div>
            
            {manualQuestions.map((q, idx) => (
              <div key={q.id} className="bg-white p-6 rounded-3xl border border-slate-100 space-y-4 shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full uppercase">Question {idx + 1}</span>
                    <select 
                      value={q.type} 
                      onChange={e => updateManualQuestion(q.id!, 'type', e.target.value)}
                      className="text-[10px] font-bold bg-white border border-slate-200 rounded-lg p-1 outline-none text-black"
                    >
                      <option value="QCM">QCM</option>
                      <option value="Question ouverte">Réponse Libre</option>
                    </select>
                  </div>
                  {manualQuestions.length > 1 && (
                    <button onClick={() => removeManualQuestion(q.id!)} className="text-rose-600 p-1 hover:bg-rose-50 rounded-full transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  )}
                </div>
                
                <input 
                  type="text" 
                  placeholder="Énoncé de la question..." 
                  className="w-full p-3 bg-slate-50 rounded-xl text-black font-bold border-none focus:ring-2 focus:ring-emerald-500" 
                  value={q.text || ''} 
                  onChange={e => updateManualQuestion(q.id!, 'text', e.target.value)} 
                />

                {q.type === 'QCM' ? (
                  <div className="grid grid-cols-1 gap-2">
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className="relative">
                        <input 
                          type="text" 
                          placeholder={`Option ${oIdx + 1} ${oIdx === 0 ? '(La bonne réponse)' : ''}`} 
                          className={`w-full p-3 pl-10 bg-slate-50 rounded-xl text-sm border-2 ${oIdx === 0 ? 'border-emerald-200 bg-emerald-50/20' : 'border-transparent'}`} 
                          value={opt} 
                          onChange={e => {
                            const opts = [...(q.options || [])];
                            opts[oIdx] = e.target.value;
                            updateManualQuestion(q.id!, 'options', opts);
                            if (oIdx === 0) updateManualQuestion(q.id!, 'correctAnswer', e.target.value);
                          }} 
                        />
                        <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 ${oIdx === 0 ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300'}`}></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <input 
                    type="text" 
                    placeholder="Réponse attendue..." 
                    className="w-full p-3 bg-emerald-50/20 border-2 border-emerald-100 rounded-xl text-sm text-black font-bold outline-none focus:ring-2 focus:ring-emerald-500" 
                    value={q.correctAnswer || ''} 
                    onChange={e => updateManualQuestion(q.id!, 'correctAnswer', e.target.value)} 
                  />
                )}
                
                <input 
                  type="text" 
                  placeholder="Explication pédagogique (facultatif)" 
                  className="w-full p-3 bg-slate-50 rounded-xl text-xs text-black/60 italic border-none focus:ring-1 focus:ring-emerald-300" 
                  value={q.explanation || ''} 
                  onChange={e => updateManualQuestion(q.id!, 'explanation', e.target.value)} 
                />
              </div>
            ))}

            <button 
              onClick={addManualQuestion}
              className="w-full py-4 border-2 border-dashed border-emerald-200 rounded-3xl text-emerald-600 font-black hover:bg-emerald-50 transition-all flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Ajouter une question
            </button>

            {error && <p className="text-rose-600 text-sm font-bold text-center bg-rose-50 p-3 rounded-xl">{error}</p>}

            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t flex justify-center z-50">
              <button 
                onClick={handleManualSubmit} 
                className="w-full max-w-md bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-emerald-700 transition-all transform active:scale-95"
              >
                Publier le quiz ({manualQuestions.length})
              </button>
            </div>
          </div>
        </Layout>
      )}

      {state === AppState.GENERATING && (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin mb-6"></div>
          <h2 className="text-xl font-black text-black">Création de votre quiz...</h2>
        </div>
      )}

      {state === AppState.TAKING_QUIZ && currentQuiz && (
        <Layout title={currentQuiz.topic} onBack={resetToHome}>
          <div className="space-y-6 pb-32">
            {currentQuiz.questions.map((q, idx) => (
              <div key={q.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm animate-slideIn">
                <p className="text-black font-black text-lg mb-6 leading-tight"><span className="text-emerald-600 mr-2">#{idx+1}</span>{q.text}</p>
                {q.type === 'QCM' && q.options ? (
                  <div className="space-y-3">
                    {q.options.map(opt => {
                      const isSelected = userAnswers.find(ua => ua.questionId === q.id)?.answer === opt;
                      return (
                        <button key={opt} onClick={() => setUserAnswers([...userAnswers.filter(a => a.questionId !== q.id), { questionId: q.id, answer: opt }])} className={`w-full text-left p-4 rounded-2xl border-2 transition-all font-bold ${isSelected ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-50 bg-slate-50 text-black hover:bg-slate-100'}`}>{opt}</button>
                      );
                    })}
                  </div>
                ) : (
                  <textarea placeholder="Votre réponse..." className="w-full p-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:border-emerald-500 outline-none h-32 text-black font-medium" onChange={e => setUserAnswers([...userAnswers.filter(a => a.questionId !== q.id), { questionId: q.id, answer: e.target.value }])} />
                )}
              </div>
            ))}
          </div>
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t flex justify-center">
            <button onClick={handleCorrection} className="w-full max-w-md bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-xl">Vérifier mes réponses</button>
          </div>
        </Layout>
      )}

      {state === AppState.RESULTS && currentQuiz && results && (
        <Layout title="Résultats" onBack={resetToHome}>
          <div className="mb-8 p-8 bg-black rounded-3xl text-white text-center shadow-xl animate-fadeIn border-b-4 border-emerald-500">
            <p className="text-white/60 text-xs font-black uppercase tracking-widest mb-2">Score de maîtrise</p>
            <div className="text-6xl font-black mb-2">{results.filter(r => r.isCorrect).length}<span className="text-3xl text-white/40">/{currentQuiz.questions.length}</span></div>
          </div>
          <div className="space-y-6 pb-20">
            {currentQuiz.questions.map((q) => {
              const res = results.find(r => r.questionId === q.id);
              const ua = userAnswers.find(a => a.questionId === q.id);
              return (
                <div key={q.id} className={`bg-white p-6 rounded-3xl border-2 ${res?.isCorrect ? 'border-emerald-100' : 'border-rose-100'}`}>
                   <div className="flex justify-between items-center mb-4">
                    <span className={`text-xs font-black px-4 py-1 rounded-full uppercase ${res?.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{res?.isCorrect ? 'Succès' : 'Erreur'}</span>
                  </div>
                  <p className="text-black font-bold mb-4">{q.text}</p>
                  <div className="p-3 bg-slate-50 rounded-xl text-sm border border-slate-100 mb-4">
                    <span className="block text-[10px] font-black text-black/40 uppercase mb-1">Votre réponse</span>
                    <p className={`font-bold ${res?.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>{ua?.answer || 'Vide'}</p>
                  </div>
                  {!res?.isCorrect && (
                    <div className="p-3 bg-emerald-50/50 rounded-xl text-sm border border-emerald-100 mb-4">
                      <span className="block text-[10px] font-black text-emerald-600 uppercase mb-1">La bonne réponse</span>
                      <p className="text-black font-bold">{q.correctAnswer}</p>
                    </div>
                  )}
                  <div className="bg-emerald-50/30 p-4 rounded-2xl border border-emerald-100">
                    <h4 className="text-emerald-900 font-black text-[10px] mb-1 uppercase tracking-widest">Analyse pédagogique</h4>
                    <p className="text-black text-sm leading-relaxed font-medium">{res?.feedback || q.explanation}</p>
                  </div>
                </div>
              );
            })}
            <button onClick={resetToHome} className="w-full bg-black text-white font-bold py-4 rounded-2xl shadow-lg mt-4">Nouveau quiz</button>
          </div>
        </Layout>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out; }
        .animate-slideIn { animation: slideIn 0.4s ease-out; }
      `}</style>
    </>
  );
}
