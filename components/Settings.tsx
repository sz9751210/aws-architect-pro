
import React from 'react';
import { useLanguage } from '../utils/i18n';
import { Globe, Settings as SettingsIcon, Check } from 'lucide-react';

export const Settings = () => {
    const { lang, setLang, t } = useLanguage();

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-slate-100 rounded-lg">
                        <SettingsIcon className="w-6 h-6 text-slate-600" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">{t('settingsTitle')}</h2>
                        <p className="text-slate-500">{t('settingsSubtitle')}</p>
                    </div>
                </div>

                <div className="max-w-2xl">
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                            <Globe className="w-4 h-4 text-slate-500" />
                            <span className="font-bold text-slate-700 text-sm">{t('langSelect')}</span>
                        </div>
                        <div className="p-6 bg-white space-y-4">
                            <p className="text-sm text-slate-500 mb-4">{t('langDesc')}</p>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button 
                                    onClick={() => setLang('en')}
                                    className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                                        lang === 'en' 
                                        ? 'border-blue-500 bg-blue-50' 
                                        : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">🇺🇸</span>
                                        <div className="text-left">
                                            <div className={`font-bold ${lang === 'en' ? 'text-blue-700' : 'text-slate-700'}`}>English</div>
                                            <div className="text-xs text-slate-500">International</div>
                                        </div>
                                    </div>
                                    {lang === 'en' && <div className="bg-blue-500 rounded-full p-1"><Check className="w-3 h-3 text-white" /></div>}
                                </button>

                                <button 
                                    onClick={() => setLang('zh-TW')}
                                    className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                                        lang === 'zh-TW' 
                                        ? 'border-blue-500 bg-blue-50' 
                                        : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">🇹🇼</span>
                                        <div className="text-left">
                                            <div className={`font-bold ${lang === 'zh-TW' ? 'text-blue-700' : 'text-slate-700'}`}>繁體中文</div>
                                            <div className="text-xs text-slate-500">Traditional Chinese</div>
                                        </div>
                                    </div>
                                    {lang === 'zh-TW' && <div className="bg-blue-500 rounded-full p-1"><Check className="w-3 h-3 text-white" /></div>}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
