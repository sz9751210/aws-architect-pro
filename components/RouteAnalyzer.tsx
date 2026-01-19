import React, { useState } from 'react';
import { AwsRouteTable, AwsAccount, AwsRoute } from '../types';
import { Router, Search, CheckCircle2, AlertTriangle, ArrowRight, Server, Globe, Share2, ArrowRightLeft } from 'lucide-react';

interface RouteAnalyzerProps {
    routeTables: AwsRouteTable[];
    accounts: AwsAccount[];
}

export const RouteAnalyzer: React.FC<RouteAnalyzerProps> = ({ routeTables, accounts }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRtId, setSelectedRtId] = useState<string | null>(routeTables.length > 0 ? routeTables[0].id : null);

    const filteredRts = routeTables.filter(rt => 
        rt.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (rt.tags?.Name && rt.tags.Name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const selectedRt = routeTables.find(rt => rt.id === selectedRtId);

    // Identify blackhole routes
    const isBlackhole = (route: AwsRoute) => route.state === 'blackhole';
    
    // Determine route type icon
    const getTargetIcon = (target: string) => {
        if (target === 'local') return <Server className="w-4 h-4 text-slate-500" />;
        if (target.startsWith('igw-')) return <Globe className="w-4 h-4 text-green-600" />;
        if (target.startsWith('nat-')) return <Globe className="w-4 h-4 text-blue-600" />; // NAT looks like globe too
        if (target.startsWith('tgw-')) return <Share2 className="w-4 h-4 text-purple-600" />;
        if (target.startsWith('pcx-')) return <ArrowRightLeft className="w-4 h-4 text-orange-600" />;
        return <Router className="w-4 h-4 text-slate-400" />;
    };

    return (
        <div className="flex gap-6 h-[800px]">
            {/* List */}
            <div className="w-80 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Router className="w-5 h-5 text-orange-600" />
                        Route Tables
                    </h3>
                    <div className="mt-3 relative">
                         <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                         <input 
                            type="text"
                            placeholder="Search Route Tables..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                         />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredRts.map(rt => {
                        const name = rt.tags?.Name || rt.id;
                        const hasIssue = rt.routes.some(r => isBlackhole(r));
                        return (
                            <div 
                                key={rt.id}
                                onClick={() => setSelectedRtId(rt.id)}
                                className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                                    selectedRtId === rt.id 
                                    ? 'bg-orange-50 border-l-4 border-l-orange-500' 
                                    : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="flex justify-between items-start">
                                    <div className="font-medium text-slate-800 text-sm truncate w-48">{name}</div>
                                    {hasIssue && <AlertTriangle className="w-4 h-4 text-red-500" />}
                                </div>
                                <div className="text-xs text-slate-500 font-mono mt-1">{rt.id}</div>
                                <div className="mt-2 flex gap-2">
                                    {rt.isMain && <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 rounded font-bold">Main</span>}
                                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 rounded">{rt.routes.length} Routes</span>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Detail View */}
            <div className="flex-1 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                {selectedRt ? (
                    <>
                        <div className="px-6 py-6 border-b border-slate-200 bg-slate-50/50">
                            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                {selectedRt.tags?.Name || selectedRt.id}
                            </h2>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                                <span className="flex items-center gap-1"><Router className="w-4 h-4" /> VPC: <span className="font-mono text-slate-700">{selectedRt.vpcId}</span></span>
                                {selectedRt.isMain && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold">Main Route Table</span>}
                            </div>
                        </div>

                        <div className="p-6">
                            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Active Routes</h3>
                            <div className="overflow-hidden rounded-lg border border-slate-200">
                                <table className="min-w-full text-left text-sm">
                                    <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                                        <tr>
                                            <th className="px-4 py-3">Destination</th>
                                            <th className="px-4 py-3">Target</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Propagation</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {selectedRt.routes.map((route, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 font-mono font-bold text-slate-700">{route.destinationCidr}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        {getTargetIcon(route.target)}
                                                        <span className="font-mono text-slate-600">{route.target}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold uppercase w-fit ${
                                                        route.state === 'active' 
                                                        ? 'bg-emerald-100 text-emerald-700' 
                                                        : 'bg-black text-white'
                                                    }`}>
                                                        {route.state === 'active' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                                                        {route.state}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-slate-400 italic">
                                                    {route.origin || 'Static'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-8">
                                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Subnet Associations</h3>
                                <div className="flex flex-wrap gap-2">
                                    {selectedRt.associations.length > 0 ? (
                                        selectedRt.associations.map(assoc => (
                                            <div key={assoc.subnetId} className="bg-slate-100 border border-slate-200 px-3 py-2 rounded-md flex items-center gap-2">
                                                <Server className="w-4 h-4 text-slate-400" />
                                                <span className="font-mono text-sm text-slate-700">{assoc.subnetId}</span>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-slate-400 italic text-sm">No explicit subnet associations (Using Main table rules if this is Main).</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Router className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select a Route Table to view details.</p>
                    </div>
                )}
            </div>
        </div>
    );
};