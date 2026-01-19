import React from 'react';
import { CloudWatchAlarm } from '../types';
import { Bell, Activity, CheckCircle, AlertTriangle, HelpCircle, LineChart, RefreshCw } from 'lucide-react';

interface CloudWatchViewerProps {
    alarms: CloudWatchAlarm[];
}

export const CloudWatchViewer: React.FC<CloudWatchViewerProps> = ({ alarms }) => {
    
    // Sort alarms: ALARM first, then INSUFFICIENT, then OK
    const sortedAlarms = [...alarms].sort((a, b) => {
        const priority = { 'ALARM': 0, 'INSUFFICIENT_DATA': 1, 'OK': 2 };
        return priority[a.state] - priority[b.state];
    });

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-sm font-medium">In Alarm</p>
                        <p className="text-3xl font-bold text-red-600">{alarms.filter(a => a.state === 'ALARM').length}</p>
                    </div>
                    <div className="bg-red-50 p-3 rounded-full">
                        <Bell className="w-6 h-6 text-red-500" />
                    </div>
                 </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-sm font-medium">Insufficient Data</p>
                        <p className="text-3xl font-bold text-slate-600">{alarms.filter(a => a.state === 'INSUFFICIENT_DATA').length}</p>
                    </div>
                    <div className="bg-slate-100 p-3 rounded-full">
                        <HelpCircle className="w-6 h-6 text-slate-500" />
                    </div>
                 </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-sm font-medium">OK</p>
                        <p className="text-3xl font-bold text-emerald-600">{alarms.filter(a => a.state === 'OK').length}</p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-full">
                        <CheckCircle className="w-6 h-6 text-emerald-500" />
                    </div>
                 </div>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Activity className="w-5 h-5 text-pink-600" />
                        Alarms & Metrics
                    </h3>
                    <button className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-600">
                        <RefreshCw className="w-3 h-3" /> Refresh
                    </button>
                </div>
                
                <div className="divide-y divide-slate-100">
                    {sortedAlarms.map((alarm, idx) => (
                        <div key={idx} className="p-6 hover:bg-slate-50 transition-colors flex flex-col md:flex-row gap-6">
                            {/* Alarm Status Icon */}
                            <div className="shrink-0 pt-1">
                                {alarm.state === 'ALARM' && <AlertTriangle className="w-8 h-8 text-red-500" />}
                                {alarm.state === 'OK' && <CheckCircle className="w-8 h-8 text-emerald-500" />}
                                {alarm.state === 'INSUFFICIENT_DATA' && <HelpCircle className="w-8 h-8 text-slate-400" />}
                            </div>

                            {/* Alarm Details */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                    <h4 className="text-lg font-bold text-slate-800 truncate" title={alarm.name}>{alarm.name}</h4>
                                    <span className={`text-xs px-2 py-0.5 rounded font-bold ${
                                        alarm.state === 'ALARM' ? 'bg-red-100 text-red-700' :
                                        alarm.state === 'OK' ? 'bg-emerald-100 text-emerald-700' :
                                        'bg-slate-200 text-slate-600'
                                    }`}>
                                        {alarm.state}
                                    </span>
                                </div>
                                <div className="text-sm text-slate-600 mb-2">
                                    <span className="font-mono text-slate-500">{alarm.namespace}</span> / <span className="font-semibold">{alarm.metricName}</span>
                                </div>
                                <p className="text-xs text-slate-500">
                                    Threshold: {alarm.statistic} {alarm.comparisonOperator.replace(/([A-Z])/g, ' $1').toLowerCase()} <strong>{alarm.threshold}</strong> for {alarm.evaluationPeriods} period(s) of {alarm.period}s.
                                </p>
                            </div>

                            {/* Simulated Chart */}
                            <div className="w-full md:w-64 h-24 bg-slate-50 border border-slate-200 rounded flex flex-col items-center justify-center relative overflow-hidden">
                                {alarm.state !== 'INSUFFICIENT_DATA' ? (
                                    <>
                                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-1 h-full pt-4">
                                            {/* Mock bars */}
                                            {Array.from({length: 12}).map((_, i) => {
                                                // Generate mock height based on state
                                                let h = 20;
                                                if (alarm.state === 'ALARM') h = 60 + Math.random() * 40;
                                                else h = 10 + Math.random() * 30;
                                                
                                                return (
                                                    <div key={i} className={`w-2 rounded-t-sm ${h > 80 ? 'bg-red-400' : 'bg-blue-300'}`} style={{ height: `${h}%` }}></div>
                                                )
                                            })}
                                        </div>
                                        {/* Threshold Line */}
                                        <div className="absolute w-full border-t border-red-400 border-dashed top-[20%] opacity-50" title="Threshold"></div>
                                    </>
                                ) : (
                                    <div className="text-xs text-slate-400 flex flex-col items-center gap-1">
                                        <LineChart className="w-4 h-4 opacity-50" />
                                        No Data
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
