import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';
import { generateText, generateSpeech, decode, decodeAudioData, teacherSystemInstruction } from '../services/geminiService';
import { SendIcon, MicIcon, MuteIcon, UnmuteIcon, TeacherIcon } from './Icons';
import { useLanguage } from '../contexts/LanguageContext';

interface TeacherViewProps {
  addXP: (amount: number) => void;
}

const SpeakingIndicator: React.FC = () => {
    const { t } = useLanguage();
    return (
        <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary-accent to-secondary flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
            </div>
            <div className="text-sm text-main-text/80">{t('teacherSpeaking')}</div>
        </div>
    );
};

export const TeacherView: React.FC<TeacherViewProps> = ({ addXP }) => {
  const { t, currentLanguage } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', text: t('teacherWelcome'), sender: 'ai' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const speechRecognition = useRef<any | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [audioQueue, setAudioQueue] = useState<string[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handleSendRef = useRef(handleSend);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);
  
  useEffect(() => {
    handleSendRef.current = handleSend;
  });

  useEffect(() => {
     if ('webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.lang = currentLanguage.code;
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSendRef.current(transcript);
      };
      speechRecognition.current = recognition;
    }
  }, [currentLanguage.code]);

  useEffect(() => {
    if (!isPlayingAudio && audioQueue.length > 0 && !isMuted) {
      const audioData = audioQueue[0];
      playAudio(audioData);
      setAudioQueue(prev => prev.slice(1));
    }
  }, [audioQueue, isPlayingAudio, isMuted]);

  useEffect(() => {
    if (isMuted && audioSourceRef.current) {
        audioSourceRef.current.stop();
        setIsPlayingAudio(false);
    }
  }, [isMuted]);

  async function playAudio(base64Audio: string) {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;
    
    setIsPlayingAudio(true);
    try {
        const decodedData = decode(base64Audio);
        const audioBuffer = await decodeAudioData(decodedData, audioContext);
        const source = audioContext.createBufferSource();
        audioSourceRef.current = source;
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        source.onended = () => {
            setIsPlayingAudio(false);
            audioSourceRef.current = null;
        };
    } catch (error) {
        console.error("Error playing audio:", error);
        setIsPlayingAudio(false);
    }
  };

  async function handleSend(text?: string) {
    const currentInput = text || input;
    if (currentInput.trim() === '') return;

    const userMessage: Message = { id: Date.now().toString(), text: currentInput, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    
    // Use translated regex patterns
    const creatorKeywords = t('creatorKeywords').split('|');
    const creatorRegex = new RegExp(`\\b(${creatorKeywords.join('|')})\\b`, 'i');


    try {
      let aiResponseText = '';
      if (creatorRegex.test(currentInput)) {
        aiResponseText = t('creatorResponse');
      } else {
        aiResponseText = await generateText(currentInput, teacherSystemInstruction, currentLanguage.name);
      }
      addAiMessage(aiResponseText);
      addXP(15);
    } catch (error) {
        console.error(error);
        addAiMessage(t('errorGeneral'));
    }
  };
  
  async function addAiMessage(text: string) {
      const aiMessage: Message = { id: Date.now().toString() + '-ai', text, sender: 'ai' };
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);

      const audioData = await generateSpeech(text);
      if (audioData) {
        setAudioQueue(prev => [...prev, audioData]);
      }
  }

  const handleMicClick = () => {
    if (isListening) {
      speechRecognition.current?.stop();
    } else {
      speechRecognition.current?.start();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] max-h-[800px] bg-black/20 backdrop-blur-md rounded-2xl border border-primary-accent/20 shadow-xl shadow-primary-accent/10 animate-fadeIn">
       <div className="flex items-center justify-between p-4 border-b border-primary-accent/20">
         <div className="flex items-center space-x-3">
            <TeacherIcon className="w-8 h-8 text-primary-accent"/>
            <h2 className="text-xl font-orbitron text-primary-accent">{t('teacherTitle')}</h2>
         </div>
         <button onClick={() => setIsMuted(!isMuted)} className="p-2 bg-secondary/50 rounded-full text-white hover:bg-secondary transition-colors">
            {isMuted ? <MuteIcon className="w-6 h-6"/> : <UnmuteIcon className="w-6 h-6" />}
         </button>
       </div>
      <div className="flex-grow p-6 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4 animate-fadeIn`} style={{animationDelay: `${index * 50}ms`}}>
            <div className={`max-w-md p-4 rounded-3xl ${msg.sender === 'user' ? 'bg-secondary text-white rounded-br-lg' : 'bg-gray-700/50 text-main-text rounded-bl-lg border-primary-accent/30'}`}>
              <p className="whitespace-pre-wrap" dir={t('textDirection')}>{msg.text}</p>
            </div>
          </div>
        ))}
        {isTyping && <div className="flex justify-start mb-4"><SpeakingIndicator/></div>}
        <div ref={chatEndRef} />
      </div>

      <div className="p-4 border-t border-primary-accent/20">
        <div className="flex items-center bg-gray-800/50 rounded-full p-2 border border-secondary/50 focus-within:border-primary-accent transition-all duration-300">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t('teacherPlaceholder')}
            className="flex-grow bg-transparent focus:outline-none px-4"
          />
          <button onClick={handleMicClick} className={`p-2 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-main-text/70 hover:text-primary-accent'}`}>
            <MicIcon className="w-6 h-6" />
          </button>
          <button onClick={() => handleSend()} className="p-2 bg-secondary rounded-full text-white hover:bg-primary-accent transition-all duration-300 transform hover:scale-110">
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};