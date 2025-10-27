import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { UserStats } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface DashboardViewProps {
  userStats: UserStats;
}

const COLORS = ['#00E0FF', '#1f6feb', '#00BFFF', '#8A2BE2', '#4169E1'];

const subjectData = (subjects: Record<string, number>) => {
    return Object.entries(subjects).map(([name, value]) => ({ name, value }));
};

const xpData = (xp: number, level: number, levelLabel: string) => {
    const history = [];
    for(let i = 1; i <= level; i++) {
        history.push({ name: `${levelLabel} ${i}`, xp: i === level ? xp % 100 : 100 });
    }
    return history;
}

const ProgressBar: React.FC<{ value: number; max: number; label: string }> = ({ value, max, label }) => (
    <div>
        <div className="flex justify-between mb-1">
            <span className="text-base font-medium text-main-text">{label}</span>
            <span className="text-sm font-medium text-main-text">{value} / {max}</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2.5">
            <div className="bg-gradient-to-r from-secondary to-primary-accent h-2.5 rounded-full" style={{ width: `${(value / max) * 100}%` }}></div>
        </div>
    </div>
);


export const DashboardView: React.FC<DashboardViewProps> = ({ userStats }) => {
    const { t } = useLanguage();
    const currentLevelXP = userStats.xp % 100;
    const subjects = subjectData(userStats.subjects);
    const levelLabel = t('level');
    
  return (
    <div className="p-6 bg-black/20 backdrop-blur-md rounded-2xl border border-primary-accent/20 shadow-xl shadow-primary-accent/10 animate-fadeIn">
        <h2 className="text-3xl font-orbitron text-primary-accent mb-6">{t('dashboardTitle')}</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="p-4 bg-gray-800/40 rounded-lg border border-secondary/30 text-center">
                <p className="text-lg text-main-text/80">{t('level')}</p>
                <p className="text-4xl font-bold font-orbitron text-primary-accent">{userStats.level}</p>
            </div>
             <div className="p-4 bg-gray-800/40 rounded-lg border border-secondary/30 text-center">
                <p className="text-lg text-main-text/80">{t('totalXP')}</p>
                <p className="text-4xl font-bold font-orbitron text-primary-accent">{userStats.xp}</p>
            </div>
             <div className="p-4 bg-gray-800/40 rounded-lg border border-secondary/30 text-center">
                <p className="text-lg text-main-text/80">{t('motivation')}</p>
                <p className="text-4xl font-bold font-orbitron text-primary-accent">{userStats.motivation}%</p>
            </div>
        </div>
        
        <div className="mb-8">
           <ProgressBar value={currentLevelXP} max={100} label={`${levelLabel} ${userStats.level} ${t('progress')}`} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="p-4 bg-gray-800/40 rounded-lg border border-secondary/30">
                <h3 className="text-xl font-orbitron text-primary-accent mb-4">{t('subjectMastery')}</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie data={subjects} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} fill="#8884d8" label>
                             {subjects.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0d1117', border: '1px solid #1f6feb' }} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="p-4 bg-gray-800/40 rounded-lg border border-secondary/30">
                 <h3 className="text-xl font-orbitron text-primary-accent mb-4">{t('xpHistory')}</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={xpData(userStats.xp, userStats.level, levelLabel)}>
                        <XAxis dataKey="name" stroke="#E6EDF3" />
                        <YAxis stroke="#E6EDF3" />
                        <Tooltip contentStyle={{ backgroundColor: '#0d1117', border: '1px solid #1f6feb' }} />
                        <Legend />
                        <Bar dataKey="xp" fill="url(#colorUv)" />
                         <defs>
                            <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#00E0FF" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#1f6feb" stopOpacity={0.8}/>
                            </linearGradient>
                        </defs>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    </div>
  );
};
