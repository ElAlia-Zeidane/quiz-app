
import { GoogleGenAI, Type } from "@google/genai";
import { Quiz, Level, QuestionType, Question, UserAnswer, EvaluationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateQuiz = async (topic: string, level: Level, type: QuestionType): Promise<Quiz> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Génère un quiz de 5 questions sur le sujet suivant : "${topic}". 
      Niveau : ${level}. 
      Type de questions : ${type}. 
      
      CONTRAINTES CRITIQUES POUR LES QCM :
      - Les 4 options (la bonne et les 3 distracteurs) doivent être extrêmement homogènes.
      - Elles doivent appartenir au même domaine sémantique et à la même catégorie (ex: si c'est une date, toutes les options sont des dates proches ; si c'est un personnage, tous doivent être des contemporains du même domaine).
      - Évite les options absurdes ou trop éloignées du sujet pour maintenir un défi pédagogique réel.
      
      Chaque question doit avoir une explication pédagogique courte (max 3 lignes).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING },
                type: { type: Type.STRING },
                options: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  description: "Requis seulement si le type est QCM. Toujours 4 options plausibles."
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ["id", "text", "type", "correctAnswer", "explanation"],
            },
          },
        },
      },
    },
  });

  try {
    const data = JSON.parse(response.text || "{}");
    return {
      ...data,
      level
    } as Quiz;
  } catch (error) {
    console.error("Failed to parse quiz JSON:", error);
    throw new Error("Erreur lors de la génération du quiz.");
  }
};

export const evaluateAnswers = async (quiz: Quiz, userAnswers: UserAnswer[]): Promise<EvaluationResult[]> => {
  const prompt = `Évalue les réponses suivantes pour le quiz "${quiz.topic}" (${quiz.level}).
    Questions et Réponses utilisateur :
    ${quiz.questions.map(q => {
      const ua = userAnswers.find(a => a.questionId === q.id);
      return `Q: ${q.text}\nType: ${q.type}\nBonne réponse attendue: ${q.correctAnswer}\nRéponse utilisateur: ${ua?.answer || 'Aucune réponse'}`;
    }).join('\n\n')}
    
    Pour chaque question, détermine si c'est correct (isCorrect), donne un score (0 ou 1) et un feedback bienveillant expliquant pourquoi.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            questionId: { type: Type.STRING },
            isCorrect: { type: Type.BOOLEAN },
            score: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
          },
          required: ["questionId", "isCorrect", "score", "feedback"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]") as EvaluationResult[];
  } catch (error) {
    console.error("Failed to evaluate quiz:", error);
    throw new Error("Erreur lors de la correction du quiz.");
  }
};
