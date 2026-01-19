import React, { useState, useMemo } from 'react';
import { SecurityGroup, SecurityGroupRule } from '../types';
import { ShieldAlert, ShieldCheck, Search, AlertTriangle, Eye, Lock } from 'lucide-react';

interface SecurityAnalyzerProps {
    securityGroups: SecurityGroup[];
}

export const SecurityAnalyzer: React.FC<SecurityAnalyzerProps> = ({ securityGroups }) => {
    const [search, setSearch] = useState('');
    const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium'>('all');

    // Risk Assessment Logic
    const analyzeRule = (rule: SecurityGroupRule) => {
        let riskLevel = 'low';
        let warning = '';

        if (rule.cidrIp === '0.0.0.0/0') {
            if (rule.protocol === 'all') {
                riskLevel = 'critical';
                warning = 'All traffic allowed from internet';
            } else if (rule.fromPort === 22 || (rule.fromPort <= 22 && rule.toPort >= 22)) {
                riskLevel = 'high';
                warning = 'SSH open to world';
            } else if (rule.fromPort === 3389 || (rule.fromPort <= 3389 && rule.toPort >= 3389)) {
                riskLevel = 'high';
                warning = 'RDP open to world';
            } else if (rule.fromPort === 80 || rule.fromPort === 443) {
                riskLevel = 'low'; // Generally acceptable for web servers
                warning = 'Public Web Access';
            } else {
                riskLevel = 'medium';
                warning = `Public access to port ${rule.fromPort}`;
            }
        }
        return { riskLevel, warning };
    };

    const enrichedGroups = useMemo(() => {
        return securityGroups.map(sg => {
            const risks = sg.inboundRules.map(r => analyzeRule(r)).filter(r => r.riskLevel !== 'low');
            const maxRisk = risks.some(r => r.riskLevel === 'critical') ? 'critical' :
                            risks.some(r => r.riskLevel === 'high') ? 'high' :
                            risks.some(r => r.riskLevel === 'medium') ? 'medium' : 'low';
            
            return { ...sg, maxRisk, risks };
        });
    }, [securityGroups]);

    const filteredGroups = useMemo(() => {
        return enrichedGroups.filter(sg => {
            const matchesSearch = sg.groupName.toLowerCase().includes(search.toLowerCase()) || 
                                  sg.groupId.toLowerCase().includes(search.toLowerCase());
            
            const matchesRisk = riskFilter === 'all' || sg.maxRisk === riskFilter || (riskFilter === 'high' && sg.maxRisk === 'critical');
            
            return matchesSearch && matchesRisk;
        });
    }, [enrichedGroups, search, riskFilter]);

    return (
        <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-red-100 rounded-full">
                        <AlertTriangle className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Critical/High Risks</p>
                        <p className="text-2xl font-bold text-slate-800">
                            {enrichedGroups.filter(g => g.maxRisk === 'high' || g.maxRisk === 'critical').length}
                        </p>
                    </div>
                </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-amber-100 rounded-full">
                        <Eye className="w-6 h-6 text-amber-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Publicly Accessible</p>
                        <p className="text-2xl font-bold text-slate-800">
                             {enrichedGroups.filter(g => g.inboundRules.some(r => r.cidrIp === '0.0.0.0/0')).length}
                        </p>
                    </div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-100 rounded-full">
                        <Lock className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Total Security Groups</p>
                        <p className="text-2xl font-bold text-slate-800">{securityGroups.length}</p>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                <div className="relative w-full sm:w-96">
                    <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Search Security Groups..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button 
                        onClick={() => setRiskFilter('all')}
                        className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${riskFilter === 'all' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        All
                    </button>
                    <button 
                        onClick={() => setRiskFilter('high')}
                        className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${riskFilter === 'high' ? 'bg-white shadow text-red-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        High Risk
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-3">Security Group</th>
                            <th className="px-6 py-3">VPC</th>
                            <th className="px-6 py-3">Risk Assessment</th>
                            <th className="px-6 py-3">Inbound Rules (Preview)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredGroups.map(sg => (
                            <tr key={sg.groupId} className="hover:bg-slate-50">
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-slate-800">{sg.groupName}</span>
                                        <span className="text-xs text-slate-400 font-mono">{sg.groupId}</span>
                                        <p className="text-xs text-slate-500 mt-1">{sg.description}</p>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-slate-600 font-mono text-xs">
                                    {sg.vpcId}
                                </td>
                                <td className="px-6 py-4">
                                    {sg.maxRisk === 'critical' || sg.maxRisk === 'high' ? (
                                        <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-800 px-2.5 py-1 rounded-full text-xs font-medium border border-red-200">
                                            <ShieldAlert className="w-3 h-3" /> High Risk
                                        </span>
                                    ) : sg.maxRisk === 'medium' ? (
                                        <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-medium border border-amber-200">
                                            <AlertTriangle className="w-3 h-3" /> Medium
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-xs font-medium border border-emerald-200">
                                            <ShieldCheck className="w-3 h-3" /> Secure
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="space-y-1">
                                        {sg.inboundRules.slice(0, 3).map((rule, idx) => {
                                            const { riskLevel, warning } = analyzeRule(rule);
                                            const isRisk = riskLevel !== 'low';
                                            return (
                                                <div key={idx} className={`text-xs flex items-center gap-2 ${isRisk ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                                                    <span className="font-mono w-16 uppercase">{rule.protocol} : {rule.fromPort}</span>
                                                    <span className="text-slate-400">←</span>
                                                    <span className="font-mono">{rule.cidrIp || rule.securityGroupId}</span>
                                                    {isRisk && <span className="text-[10px] bg-red-50 px-1 rounded border border-red-100 ml-auto">{warning}</span>}
                                                </div>
                                            )
                                        })}
                                        {sg.inboundRules.length > 3 && (
                                            <span className="text-xs text-slate-400 italic">+{sg.inboundRules.length - 3} more rules...</span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {filteredGroups.length === 0 && (
                    <div className="p-8 text-center text-slate-400">
                        No security groups match your filters.
                    </div>
                )}
            </div>
        </div>
    );
};
