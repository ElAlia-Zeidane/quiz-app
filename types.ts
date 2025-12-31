
export type Level = 'Débutant' | 'Intermédiaire' | 'Avancé';
export type QuestionType = 'QCM' | 'Question ouverte';
export type UserRole = 'Etudiant' | 'Enseignant';

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options?: string[]; // Only for MCQ
  correctAnswer: string;
  explanation: string;
}

export interface Quiz {
  topic: string;
  level: Level;
  questions: Question[];
}

export interface UserAnswer {
  questionId: string;
  answer: string;
}

export interface EvaluationResult {
  questionId: string;
  isCorrect: boolean;
  score: number; // 0 or 1 for MCQ, 0-1 range for Open
  feedback: string;
}

export enum AppState {
  WELCOME = 'WELCOME',
  LOGIN = 'LOGIN',
  SIGNUP = 'SIGNUP',
  FORGOT_PASSWORD = 'FORGOT_PASSWORD',
  HOME = 'HOME',
  GENERATING = 'GENERATING',
  QUIZ_CONFIG = 'QUIZ_CONFIG',
  MANUAL_CREATION = 'MANUAL_CREATION',
  TAKING_QUIZ = 'TAKING_QUIZ',
  RESULTS = 'RESULTS'
}
