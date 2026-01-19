import React, { useState } from 'react';
import { EksCluster, EksNodeGroup } from '../types';
import { Box, CheckCircle2, Server, Boxes, Network, AlertCircle, RefreshCw, Activity } from 'lucide-react';

interface EksInspectorProps {
    clusters: EksCluster[];
}

export const EksInspector: React.FC<EksInspectorProps> = ({ clusters }) => {
    const [selectedClusterId, setSelectedClusterId] = useState<string | null>(clusters.length > 0 ? clusters[0].name : null);

    const selectedCluster = clusters.find(c => c.name === selectedClusterId);

    return (
        <div className="flex gap-6 h-[800px]">
             {/* Sidebar List */}
             <div className="w-72 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Boxes className="w-5 h-5 text-orange-600" />
                        EKS Clusters
                    </h3>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {clusters.map(cluster => (
                        <div 
                            key={cluster.name}
                            onClick={() => setSelectedClusterId(cluster.name)}
                            className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                                selectedClusterId === cluster.name 
                                ? 'bg-orange-50 border-l-4 border-l-orange-500' 
                                : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                            }`}
                        >
                             <div className="font-medium text-slate-800">{cluster.name}</div>
                             <div className="flex items-center gap-2 mt-2">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                                    cluster.status === 'ACTIVE' 
                                    ? 'bg-green-100 text-green-700 border-green-200' 
                                    : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                                }`}>
                                    {cluster.status}
                                </span>
                                <span className="text-xs text-slate-500">v{cluster.version}</span>
                             </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                {selectedCluster ? (
                    <>
                        {/* Header */}
                        <div className="px-6 py-6 border-b border-slate-200 bg-slate-50/50">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                        {selectedCluster.name}
                                        <div className="flex gap-2">
                                            {selectedCluster.tags && Object.entries(selectedCluster.tags).map(([k, v]) => (
                                                <span key={k} className="text-xs font-normal bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md">
                                                    {k}: {v}
                                                </span>
                                            ))}
                                        </div>
                                    </h2>
                                    <p className="text-slate-500 text-sm mt-2 font-mono break-all">{selectedCluster.arn}</p>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">API Endpoint</div>
                                    <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded border border-slate-200">
                                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                        {selectedCluster.status === 'ACTIVE' ? 'Public Access' : 'Private'}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                                <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                                    <div className="text-xs text-slate-500 font-bold uppercase mb-2 flex items-center gap-2">
                                        <Network className="w-4 h-4" /> Networking
                                    </div>
                                    <div className="space-y-1 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">VPC</span>
                                            <span className="font-mono text-slate-700">{selectedCluster.vpcId}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Subnets</span>
                                            <span className="font-mono text-slate-700">{selectedCluster.subnets.length}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                                    <div className="text-xs text-slate-500 font-bold uppercase mb-2 flex items-center gap-2">
                                        <Server className="w-4 h-4" /> Compute
                                    </div>
                                    <div className="space-y-1 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Node Groups</span>
                                            <span className="font-mono text-slate-700">{selectedCluster.nodeGroups.length}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Total Nodes (Desired)</span>
                                            <span className="font-mono text-slate-700 font-bold">{selectedCluster.nodeGroups.reduce((acc, ng) => acc + ng.desiredSize, 0)}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                                     <div className="text-xs text-slate-500 font-bold uppercase mb-2 flex items-center gap-2">
                                        <Activity className="w-4 h-4" /> Version
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-2xl font-bold text-slate-700">{selectedCluster.version}</div>
                                        {selectedCluster.status === 'UPDATING' && <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Node Groups */}
                        <div className="p-6 flex-1 overflow-y-auto bg-slate-50/30">
                            <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
                                <Box className="w-5 h-5 text-slate-500" />
                                Managed Node Groups
                            </h3>
                            <div className="grid grid-cols-1 gap-4">
                                {selectedCluster.nodeGroups.map((ng, idx) => (
                                    <div key={idx} className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-lg">{ng.name}</h4>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                                        ng.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                                    }`}>
                                                        {ng.status}
                                                    </span>
                                                    <span className="text-xs text-slate-400">|</span>
                                                    <span className="text-xs font-mono text-slate-500">{ng.instanceTypes.join(', ')}</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                {/* Visual representation of nodes */}
                                                {Array.from({ length: ng.desiredSize }).map((_, i) => (
                                                    <div key={i} className="w-3 h-8 bg-emerald-400 rounded-sm" title="Healthy Node"></div>
                                                ))}
                                                {Array.from({ length: ng.maxSize - ng.desiredSize }).map((_, i) => (
                                                    <div key={i} className="w-3 h-8 bg-slate-100 border border-slate-200 rounded-sm border-dashed" title="Capacity Slot"></div>
                                                ))}
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-slate-50 p-3 rounded-md border border-slate-100">
                                            <div>
                                                <span className="text-slate-400 text-xs block">Scaling Config</span>
                                                <span className="font-mono text-slate-700">Min: {ng.minSize} / Max: {ng.maxSize}</span>
                                            </div>
                                            <div>
                                                <span className="text-slate-400 text-xs block">Desired Size</span>
                                                <span className="font-mono text-slate-700 font-bold">{ng.desiredSize}</span>
                                            </div>
                                            <div className="col-span-2">
                                                <span className="text-slate-400 text-xs block">Subnets</span>
                                                <div className="flex gap-1 mt-0.5">
                                                    {ng.subnets.map(sub => (
                                                        <span key={sub} className="text-xs bg-white border border-slate-200 px-1.5 rounded text-slate-600 font-mono">
                                                            {sub}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Boxes className="w-16 h-16 mb-4 opacity-20" />
                        <p>No clusters found.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
