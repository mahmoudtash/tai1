import React, { useState, useEffect, useRef } from 'react';
import { generateText } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';
import type { Message } from '../types';
// Fix: Replaced non-existent 'GraduationCapIcon' with 'StudyBuddyIcon'.
import { SendIcon, StudyBuddyIcon } from './Icons';

interface StudyBuddyViewProps {
    addXP: (amount: number) => void;
}

type SessionState = 'idle' | 'configuring' | 'active' | 'summary';

const BuddyOrb: React.FC = () => {
    const { t } = useLanguage();
    return (
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary-accent to-secondary animate-orb"></div>
          <div className="text-sm text-main-text/80">{t('aiThinking')}</div>
        </div>
    );
};

export const StudyBuddyView: React.FC<StudyBuddyViewProps> = ({ addXP }) => {
    const { t, currentLanguage } = useLanguage();
    const [sessionState, setSessionState] = useState<SessionState>('idle');
    const [topic, setTopic] = useState('');
    const [duration, setDuration] = useState(25); // Default 25 mins
    const [timeLeft, setTimeLeft] = useState(0);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const timerRef = useRef<number | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (sessionState === 'active' && timeLeft > 0) {
            timerRef.current = window.setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && sessionState === 'active') {
            if(timerRef.current) clearInterval(timerRef.current);
            setSessionState('summary');
            addXP(duration); // 1 XP per minute studied
        }
        return () => {
            if(timerRef.current) clearInterval(timerRef.current);
        };
    }, [sessionState, timeLeft]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const startSession = () => {
        if (!topic.trim()) return;
        setTimeLeft(duration * 60);
        setSessionState('active');
        setMessages([]);
        setIsLoading(true);
        const prompt = `I am starting a study session on "${topic}". Please give me a warm welcome and ask me my first question to test my knowledge.`;
        getBuddyResponse(prompt, true);
    };
    
    const getBuddyResponse = async (prompt: string, isFirstMessage: boolean = false) => {
        const systemInstruction = `You are an AI Study Buddy. Your personality is enthusiastic, encouraging, and patient. The user is studying "${topic}". Your goal is to keep them engaged by asking questions and giving feedback.
        - Ask one question at a time.
        - If the user answers correctly, praise them and ask the next question.
        - If the user answers incorrectly, gently correct them, provide a brief explanation, and then ask a new, slightly easier question on the same topic.
        - Keep your responses concise and friendly.
        - IMPORTANT: Your entire response MUST be in the same language as the user's prompt, which is ${currentLanguage.name}.`;
        
        const responseText = await generateText(prompt, systemInstruction, currentLanguage.name);
        
        setMessages(prev => [...prev, { id: Date.now().toString(), text: responseText, sender: 'ai' }]);
        setIsLoading(false);
    }
    
    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { id: Date.now().toString(), text: input, sender: 'user' };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const conversationHistory = messages.map(msg => `${msg.sender}: ${msg.text}`).join('\n');
        const prompt = `${conversationHistory}\nuser: ${userMessage.text}\nai:`;

        await getBuddyResponse(prompt);
    };

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const renderContent = () => {
        switch (sessionState) {
            case 'idle':
                return (
                    <div className="text-center p-8 flex flex-col items-center justify-center h-full">
                        {/* Fix: Replaced non-existent 'GraduationCapIcon' with 'StudyBuddyIcon'. */}
                        <StudyBuddyIcon className="w-24 h-24 text-primary-accent/50 mb-6" />
                        <h2 className="text-3xl font-orbitron text-primary-accent mb-4">{t('studyBuddyTitle')}</h2>
                        <p className="text-main-text/80 max-w-md mb-8">{t('studyBuddyDescription')}</p>
                        <button onClick={() => setSessionState('configuring')} className="px-8 py-4 bg-secondary rounded-full text-white font-bold font-orbitron text-xl hover:bg-primary-accent transition-all duration-300 transform hover:scale-110 shadow-lg shadow-primary-accent/20">
                            {t('startStudySession')}
                        </button>
                    </div>
                );
            case 'configuring':
                return (
                    <div className="text-center p-8 flex flex-col items-center justify-center h-full">
                         <h2 className="text-3xl font-orbitron text-primary-accent mb-8">{t('studyBuddyTitle')}</h2>
                         <div className="w-full max-w-sm space-y-6">
                            <div>
                                <label className="block text-main-text/80 mb-2">{t('sessionTopicPrompt')}</label>
                                <input type="text" value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Photosynthesis" className="w-full bg-gray-800/50 rounded-full p-3 border border-secondary/50 focus:border-primary-accent transition-all duration-300 focus:outline-none text-center" />
                            </div>
                            <div>
                                 <label className="block text-main-text/80 mb-2">{t('sessionDurationPrompt')}</label>
                                 <select value={duration} onChange={e => setDuration(Number(e.target.value))} className="w-full bg-gray-800/50 rounded-full p-3 border border-secondary/50 focus:border-primary-accent transition-all duration-300 focus:outline-none text-center appearance-none">
                                    <option value={15}>15 {t('minutes')}</option>
                                    <option value={25}>25 {t('minutes')}</option>
                                    <option value={45}>45 {t('minutes')}</option>
                                    <option value={60}>60 {t('minutes')}</option>
                                 </select>
                            </div>
                            <button onClick={startSession} disabled={!topic.trim()} className="px-8 py-3 bg-secondary rounded-full text-white font-bold font-orbitron text-lg hover:bg-primary-accent transition-all duration-300 transform hover:scale-105 shadow-lg shadow-primary-accent/20 disabled:bg-gray-600 disabled:cursor-not-allowed">
                                {t('startStudying')}
                            </button>
                         </div>
                    </div>
                );
            case 'active':
                return (
                    <div className="flex flex-col h-full">
                        <div className="p-4 border-b border-primary-accent/20 text-center">
                            <h3 className="text-lg font-orbitron text-primary-accent">{t('sessionActiveTitle')}: {topic}</h3>
                            <p className="text-2xl font-bold font-orbitron">{t('timeLeft')}: {formatTime(timeLeft)}</p>
                        </div>
                         <div className="flex-grow p-6 overflow-y-auto">
                            {messages.map((msg) => (
                              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4 animate-fadeIn`}>
                                <div className={`max-w-md p-4 rounded-3xl ${msg.sender === 'user' ? 'bg-secondary text-white rounded-br-lg' : 'bg-gray-700/50 text-main-text rounded-bl-lg border-primary-accent/30'}`}>
                                  <p className="whitespace-pre-wrap" dir={t('textDirection')}>{msg.text}</p>
                                </div>
                              </div>
                            ))}
                            {isLoading && <div className="flex justify-start mb-4"><BuddyOrb/></div>}
                            <div ref={chatEndRef} />
                        </div>
                        <div className="p-4 border-t border-primary-accent/20">
                            <div className="flex items-center bg-gray-800/50 rounded-full p-2 border border-secondary/50 focus-within:border-primary-accent transition-all duration-300">
                              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSend()} placeholder={t('buddyPlaceholder')} className="flex-grow bg-transparent focus:outline-none px-4" />
                              <button onClick={handleSend} className="p-2 bg-secondary rounded-full text-white hover:bg-primary-accent transition-all duration-300 transform hover:scale-110">
                                <SendIcon className="w-6 h-6" />
                              </button>
                            </div>
                        </div>
                    </div>
                );
            case 'summary':
                return (
                     <div className="text-center p-8 flex flex-col items-center justify-center h-full">
                        <h2 className="text-3xl font-orbitron text-primary-accent mb-4">{t('sessionSummaryTitle')}</h2>
                        <p className="text-xl text-main-text/90">{t('greatWork')}</p>
                        <div className="my-8 text-lg space-y-2">
                             <p>{t('youStudiedFor')} <span className="font-bold text-primary-accent">{duration} {t('minutes')}</span> on <span className="font-bold text-primary-accent">{topic}</span>.</p>
                             <p>{t('xpEarned')} <span className="font-bold text-primary-accent">{duration} XP</span>!</p>
                        </div>
                        <button onClick={() => setSessionState('idle')} className="px-8 py-4 bg-secondary rounded-full text-white font-bold font-orbitron text-xl hover:bg-primary-accent transition-all duration-300 transform hover:scale-110 shadow-lg shadow-primary-accent/20">
                            {t('startNewSession')}
                        </button>
                    </div>
                );

        }
    };
    
    return (
        <div className="flex flex-col h-[calc(100vh-200px)] max-h-[800px] bg-black/20 backdrop-blur-md rounded-2xl border border-primary-accent/20 shadow-xl shadow-primary-accent/10 animate-fadeIn">
            {renderContent()}
        </div>
    );
};
