
import React, { useState, useCallback } from 'react';
import { generateMindMap } from './services/geminiService';
import { ChatView } from './components/ChatView';
import { DashboardView } from './components/DashboardView';
import { TeacherView } from './components/TeacherView';
import { StudyBuddyView } from './components/StudyBuddyView';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SplashScreen } from './components/SplashScreen';
import { FocusIcon, DashboardIcon, AdIcon, PluginIcon, SpeakerIcon, WriteIcon, TranslateIcon, CodeIcon, CloseIcon, MindMapIcon, TeacherIcon, SparklesIcon, StudyBuddyIcon } from './components/Icons';
import { Toast } from './components/Toast';
import type { UserStats, ToastMessage, Plugin, MindMapNode } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useMotivationalNotifications } from './hooks/useMotivationalNotifications';
import { useInactivityDetector } from './hooks/useInactivityDetector';
import { useLanguage } from './contexts/LanguageContext';

const App: React.FC = () => {
  const { t, currentLanguage } = useLanguage();
  
  // --- START: BUILT-IN PLUGINS DEFINITION ---
  const PLUGINS: Plugin[] = [
      {
          id: 'general',
          name: t('pluginGeneralName'),
          description: t('pluginGeneralDesc'),
          icon: SparklesIcon,
          systemInstruction: `You are TAI, a friendly, intelligent, and encouraging mentor for students. Your personality is supportive and slightly futuristic. Always be positive and motivating. Break down complex topics into simple, understandable concepts.`
      },
      {
          id: 'writer',
          name: t('pluginWriterName'),
          description: t('pluginWriterDesc'),
          icon: WriteIcon,
          systemInstruction: `You are an expert writing assistant. Your goal is to help students improve their writing. Provide feedback, suggest alternative phrasing, check for grammar and style, and help structure essays and reports. Be constructive and clear in your advice.`
      },
      {
          id: 'translator',
          name: t('pluginTranslatorName'),
          description: t('pluginTranslatorDesc'),
          icon: TranslateIcon,
          systemInstruction: `You are a powerful translation engine. When given text, identify the language and translate it to the requested language. If no target language is specified, translate to English. Provide the translation directly without extra conversational text.`
      },
      {
          id: 'coder',
          name: t('pluginCoderName'),
          description: t('pluginCoderDesc'),
          icon: CodeIcon,
          systemInstruction: `You are an expert programmer and coding assistant. Help students understand programming concepts, debug code snippets, and write efficient algorithms. Provide clear explanations and format code correctly using markdown.`
      },
  ];
  const defaultPlugin = PLUGINS[0];
  // --- END: BUILT-IN PLUGINS DEFINITION ---

  const [isAppStarted, setIsAppStarted] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState<'chat' | 'dashboard' | 'plugins' | 'teacher' | 'studyBuddy'>('chat');
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activePlugin, setActivePlugin] = useLocalStorage<Plugin>('activePlugin', defaultPlugin);
  const [isTtsEnabled, setIsTtsEnabled] = useLocalStorage<boolean>('isTtsEnabled', false);

  const [mindMapData, setMindMapData] = useState<MindMapNode | null>(null);
  const [isMindMapVisible, setIsMindMapVisible] = useState(false);
  const [isGeneratingMindMap, setIsGeneratingMindMap] = useState(false);

  const [userStats, setUserStats] = useLocalStorage<UserStats>('userStats', {
    xp: 0,
    level: 1,
    motivation: 85,
    subjects: { 'General': 1 },
  });
  
  useMotivationalNotifications();
  useInactivityDetector(
    () => setToast({ id: Date.now(), type: 'info', message: t('inactiveMessage') }),
    () => setToast({ id: Date.now(), type: 'success', message: t('welcomeBackMessage') })
  );

  const addXP = useCallback((amount: number) => {
    setUserStats(prevStats => {
      const newXp = prevStats.xp + amount;
      const newLevel = Math.floor(newXp / 100) + 1;
      const motivation = Math.min(100, prevStats.motivation + Math.round(amount / 10));
      return { ...prevStats, xp: newXp, level: newLevel, motivation };
    });
  }, [setUserStats]);

  const trackSubject = useCallback((subject: string) => {
      setUserStats(prevStats => {
          const newSubjects = { ...prevStats.subjects };
          newSubjects[subject] = (newSubjects[subject] || 0) + 1;
          return { ...prevStats, subjects: newSubjects };
      });
  }, [setUserStats]);

  const handleSelectPlugin = (plugin: Plugin) => {
    setActivePlugin(plugin);
    setToast({ id: Date.now(), type: 'success', message: `${plugin.name} ${t('pluginActivated')}` });
    setCurrentView('chat');
  };

  const handleGenerateMindMap = async (text: string) => {
    setIsGeneratingMindMap(true);
    setIsMindMapVisible(true);
    setMindMapData(null);
    const data = await generateMindMap(text, currentLanguage.name);
    setMindMapData(data);
    setIsGeneratingMindMap(false);
  };

  // --- START: PLUGIN VIEW COMPONENT ---
  const PluginView: React.FC<{ activePlugin: Plugin; onSelectPlugin: (plugin: Plugin) => void; }> = ({ activePlugin, onSelectPlugin }) => (
    <div className="p-6 bg-black/20 backdrop-blur-md rounded-2xl border border-primary-accent/20 shadow-xl shadow-primary-accent/10 animate-fadeIn">
        <h2 className="text-3xl font-orbitron text-primary-accent mb-6">{t('pluginStoreTitle')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLUGINS.map(plugin => (
                <div key={plugin.id} onClick={() => onSelectPlugin(plugin)}
                     className={`p-6 bg-gray-800/40 rounded-lg border-2 transition-all duration-300 cursor-pointer group hover:border-primary-accent hover:scale-105 ${activePlugin.id === plugin.id ? 'border-primary-accent' : 'border-secondary/30'}`}>
                    <div className="flex items-center mb-3">
                        <plugin.icon className="w-8 h-8 mr-4 text-primary-accent/80 group-hover:text-primary-accent transition-colors" />
                        <h3 className="text-xl font-orbitron text-main-text">{plugin.name}</h3>
                    </div>
                    <p className="text-main-text/70">{plugin.description}</p>
                    {activePlugin.id === plugin.id && <div className="mt-4 text-xs font-bold text-primary-accent text-center py-1 px-3 bg-primary-accent/10 rounded-full">{t('active').toUpperCase()}</div>}
                </div>
            ))}
        </div>
    </div>
  );
  // --- END: PLUGIN VIEW COMPONENT ---

  // --- START: MINDMAP MODAL AND VIEW COMPONENTS ---
  const Modal: React.FC<{ children: React.ReactNode; onClose: () => void; title: string; }> = ({ children, onClose, title }) => (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] animate-fadeIn" onClick={onClose}>
      <div className="bg-background/90 border border-primary-accent/30 rounded-2xl shadow-2xl shadow-primary-accent/20 w-11/12 max-w-4xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex justify-between items-center p-4 border-b border-primary-accent/20">
          <h2 className="text-xl font-orbitron text-primary-accent">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-secondary/50">
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );

  const MindMapNodeComponent: React.FC<{ node: MindMapNode; level: number; index: number }> = ({ node, level, index }) => {
      const animationDelay = `${level * 100 + index * 40}ms`;
      return (
          <div className="flex items-start my-2 animate-fadeIn" style={{ animationDelay, transformOrigin: 'left' }}>
              <div className="relative flex-grow">
                  <p className={`p-3 rounded-lg bg-gray-800/60 border border-secondary/50 text-main-text inline-block`}>{node.topic}</p>
                  {node.children && node.children.length > 0 && (
                      <div className="pl-8 border-l-2 border-secondary/30 mt-2">
                          {node.children.map((child, idx) => (
                              <MindMapNodeComponent key={idx} node={child} level={level + 1} index={idx} />
                          ))}
                      </div>
                  )}
              </div>
          </div>
      );
  };

  const MindMapView: React.FC<{ data: MindMapNode | null }> = ({ data }) => {
    if (!data) return <div className="flex flex-col items-center justify-center h-64 text-center">
      <MindMapIcon className="w-16 h-16 text-primary-accent/30 mb-4" />
      <p className="text-main-text/70" dangerouslySetInnerHTML={{ __html: t('mindMapError') }}></p>
    </div>;
    return <MindMapNodeComponent node={data} level={0} index={0} />;
  };
  // --- END: MINDMAP MODAL AND VIEW COMPONENTS ---

  if (!isAppStarted) {
    return <SplashScreen onStart={() => setIsAppStarted(true)} />;
  }
  
  const renderView = () => {
    switch (currentView) {
        case 'dashboard':
            return <DashboardView userStats={userStats} />;
        case 'plugins':
            return <PluginView activePlugin={activePlugin} onSelectPlugin={handleSelectPlugin} />;
        case 'teacher':
            return <TeacherView addXP={addXP} />;
        case 'studyBuddy':
            return <StudyBuddyView addXP={addXP} />;
        case 'chat':
        default:
            return <ChatView addXP={addXP} trackSubject={trackSubject} activePlugin={activePlugin} onGenerateMindMap={handleGenerateMindMap} isTtsEnabled={isTtsEnabled} />;
    }
  }

  return (
    <div className={`min-h-screen font-roboto text-main-text bg-background flex flex-col transition-all duration-500`}>
      {isMindMapVisible && (
        <Modal title={t('mindMapModalTitle')} onClose={() => setIsMindMapVisible(false)}>
            {isGeneratingMindMap ? <div className="flex items-center justify-center h-64"><div className="w-16 h-16 border-4 border-primary-accent border-t-transparent rounded-full animate-spin"></div></div> : <MindMapView data={mindMapData} />}
        </Modal>
      )}
      <div className="fixed inset-0 z-[-1]">
        <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-primary-accent/20 rounded-full filter blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-secondary/20 rounded-full filter blur-3xl animate-pulse animation-delay-3000"></div>
      </div>
      
      <Header isHidden={isFocusMode} />

      <main className="flex-grow flex flex-col container mx-auto px-4 py-8 relative">
        {renderView()}
      </main>

      {!isFocusMode && (
         <div className="hidden md:block absolute top-1/2 right-4 -translate-y-1/2 p-4 bg-white/5 rounded-lg border border-primary-accent/20 shadow-lg shadow-primary-accent/10">
            <div className="w-40 h-60 flex flex-col items-center justify-center text-center">
              <AdIcon className="w-12 h-12 text-primary-accent/50 mb-4" />
              <p className="text-sm text-main-text/50">{t('advertisement')}</p>
            </div>
         </div>
      )}
      
      <div className="fixed bottom-20 right-4 flex flex-col space-y-3 z-50">
          <button
            onClick={() => setIsFocusMode(!isFocusMode)}
            className="p-3 bg-secondary/50 backdrop-blur-sm rounded-full text-white hover:bg-secondary transition-all duration-300 shadow-lg hover:shadow-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-accent"
            aria-label={t('toggleFocusMode')}
          >
            <FocusIcon className="w-6 h-6" />
          </button>
          {!isFocusMode && (
            <>
             <button
                onClick={() => setCurrentView('chat')}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${currentView === 'chat' ? 'bg-primary-accent hover:bg-primary-accent/80' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('chatView')}
              >
               <WriteIcon className="w-6 h-6" />
             </button>
              <button
                onClick={() => setCurrentView('teacher')}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${currentView === 'teacher' ? 'bg-primary-accent hover:bg-primary-accent/80' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('teacherView')}
              >
               <TeacherIcon className="w-6 h-6" />
             </button>
             <button
                onClick={() => setCurrentView('studyBuddy')}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${currentView === 'studyBuddy' ? 'bg-primary-accent hover:bg-primary-accent/80' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('studyBuddyView')}
              >
               <StudyBuddyIcon className="w-6 h-6" />
             </button>
             <button
                onClick={() => setCurrentView('dashboard')}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${currentView === 'dashboard' ? 'bg-primary-accent hover:bg-primary-accent/80' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('dashboardView')}
              >
               <DashboardIcon className="w-6 h-6" />
             </button>
             <button
                onClick={() => setCurrentView('plugins')}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${currentView === 'plugins' ? 'bg-primary-accent hover:bg-primary-accent/80' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('pluginsView')}
              >
               <PluginIcon className="w-6 h-6" />
             </button>
              <button
                onClick={() => setIsTtsEnabled(!isTtsEnabled)}
                className={`p-3 backdrop-blur-sm rounded-full text-white transition-all duration-300 shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-accent ${isTtsEnabled ? 'bg-green-500 hover:bg-green-400' : 'bg-secondary/50 hover:bg-secondary'}`}
                aria-label={t('toggleVoiceOutput')}
              >
               <SpeakerIcon className="w-6 h-6" />
             </button>
            </>
          )}
      </div>

      <Footer isHidden={isFocusMode} />
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
};

export default App;