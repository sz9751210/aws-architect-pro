import React, { useMemo, useState } from 'react';
import { AwsAccount, AwsTransitGateway, AwsVpcPeering } from '../types';
import { Cloud, Router, ArrowRightLeft, Info, ZoomIn, ZoomOut, Move } from 'lucide-react';

interface TopologyMapProps {
    data: AwsAccount[];
    tgws: AwsTransitGateway[];
    peerings: AwsVpcPeering[];
}

// Helper to calculate coordinates for nodes in a circle
const getCoordinates = (index: number, total: number, radius: number, cx: number, cy: number) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2; // Start from top
    return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle)
    };
};

export const TopologyMap: React.FC<TopologyMapProps> = ({ data, tgws, peerings }) => {
    const [zoom, setZoom] = useState(1);
    const [selectedNode, setSelectedNode] = useState<any>(null);

    // 1. Flatten all VPCs into nodes
    const nodes = useMemo(() => {
        const vpcNodes: any[] = [];
        data.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    vpcNodes.push({
                        id: vpc.id,
                        name: vpc.name,
                        cidr: vpc.primaryCidr,
                        account: acc.name,
                        region: reg.name,
                        connectedToTgw: vpc.connectedToTgwId,
                        type: 'VPC'
                    });
                });
            });
        });
        return vpcNodes;
    }, [data]);

    // 2. Identify the Hub (TGW) - For simplicity, we visualize the first TGW as center
    const activeTgw = tgws[0];
    
    // 3. Layout Configuration
    const width = 800;
    const height = 600;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 220; // Radius for VPCs

    // 4. Assign coordinates
    const positionedNodes = useMemo(() => {
        return nodes.map((node, i) => {
            const coords = getCoordinates(i, nodes.length, radius, centerX, centerY);
            return { ...node, x: coords.x, y: coords.y };
        });
    }, [nodes]);

    return (
        <div className="flex gap-4 h-[700px]">
            {/* Canvas Area */}
            <div className="flex-1 bg-slate-900 rounded-lg shadow-inner overflow-hidden relative border border-slate-800">
                
                {/* Controls */}
                <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
                    <button onClick={() => setZoom(z => Math.min(z + 0.1, 2))} className="bg-slate-800 text-slate-300 p-2 rounded hover:bg-slate-700"><ZoomIn className="w-4 h-4" /></button>
                    <button onClick={() => setZoom(z => Math.max(z - 0.1, 0.5))} className="bg-slate-800 text-slate-300 p-2 rounded hover:bg-slate-700"><ZoomOut className="w-4 h-4" /></button>
                </div>

                <div className="absolute top-4 left-4 text-slate-400 text-xs flex items-center gap-2 pointer-events-none">
                    <Move className="w-3 h-3" /> Auto-Layout: Hub & Spoke
                </div>

                {/* SVG Layer */}
                <div 
                    className="w-full h-full transition-transform duration-300 ease-out origin-center"
                    style={{ transform: `scale(${zoom})` }}
                >
                    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="pointer-events-none">
                        <defs>
                            <marker id="arrow" markerWidth="10" markerHeight="10" refX="20" refY="3" orient="auto" markerUnits="strokeWidth">
                                <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
                            </marker>
                            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
                            </linearGradient>
                        </defs>

                        {/* TGW Connections */}
                        {activeTgw && positionedNodes.map((node) => {
                            if (node.connectedToTgw === activeTgw.id) {
                                return (
                                    <line 
                                        key={`link-${node.id}`}
                                        x1={centerX} y1={centerY}
                                        x2={node.x} y2={node.y}
                                        stroke="#3b82f6"
                                        strokeWidth="2"
                                        strokeDasharray="5,5"
                                        className="animate-pulse-slow opacity-60"
                                    />
                                );
                            }
                            return null;
                        })}

                        {/* VPC Peering Connections */}
                        {peerings.map((pcx) => {
                            const source = positionedNodes.find(n => n.id === pcx.requesterVpcId);
                            const target = positionedNodes.find(n => n.id === pcx.accepterVpcId);
                            if (source && target) {
                                return (
                                    <path 
                                        key={pcx.id}
                                        d={`M${source.x},${source.y} Q${centerX},${centerY + 100} ${target.x},${target.y}`}
                                        fill="none"
                                        stroke="#10b981"
                                        strokeWidth="2"
                                        strokeDasharray="4"
                                        className="opacity-60"
                                    />
                                );
                            }
                            return null;
                        })}
                    </svg>

                    {/* Nodes Layer (HTML for interactivity) */}
                    <div className="absolute inset-0">
                        
                        {/* Center Hub (TGW) */}
                        {activeTgw && (
                             <div 
                                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center cursor-pointer group"
                                style={{ left: centerX, top: centerY }}
                                onClick={() => setSelectedNode({ ...activeTgw, type: 'Transit Gateway' })}
                            >
                                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(37,99,235,0.5)] border-4 border-slate-900 z-20 group-hover:scale-110 transition-transform">
                                    <Router className="w-8 h-8 text-white" />
                                </div>
                                <div className="mt-2 bg-slate-800/80 px-3 py-1 rounded text-white text-xs backdrop-blur-sm border border-slate-700 whitespace-nowrap z-20">
                                    {activeTgw.name}
                                </div>
                            </div>
                        )}

                        {/* Spoke VPCs */}
                        {positionedNodes.map((node) => (
                            <div 
                                key={node.id}
                                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center cursor-pointer group"
                                style={{ left: node.x, top: node.y }}
                                onClick={() => setSelectedNode(node)}
                            >
                                <div className={`w-12 h-12 rounded-lg flex items-center justify-center shadow-lg border-2 z-10 transition-all group-hover:scale-110 ${
                                    node.id === selectedNode?.id 
                                    ? 'bg-purple-100 border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]' 
                                    : 'bg-slate-800 border-slate-600 hover:border-slate-400'
                                }`}>
                                    <Cloud className={`w-6 h-6 ${node.id === selectedNode?.id ? 'text-purple-600' : 'text-slate-400'}`} />
                                </div>
                                <div className={`mt-2 px-2 py-1 rounded text-[10px] backdrop-blur-sm border whitespace-nowrap transition-colors ${
                                    node.id === selectedNode?.id 
                                    ? 'bg-purple-600 text-white border-purple-500' 
                                    : 'bg-slate-800/80 text-slate-300 border-slate-700'
                                }`}>
                                    {node.name}
                                </div>
                            </div>
                        ))}

                        {/* Peering Icons (Midpoints) */}
                         {peerings.map((pcx) => {
                            const source = positionedNodes.find(n => n.id === pcx.requesterVpcId);
                            const target = positionedNodes.find(n => n.id === pcx.accepterVpcId);
                            if (source && target) {
                                const midX = (source.x + target.x) / 2;
                                const midY = (source.y + target.y) / 2 + 50; // Offset for curve
                                return (
                                    <div 
                                        key={`icon-${pcx.id}`}
                                        className="absolute -translate-x-1/2 -translate-y-1/2 bg-emerald-900/80 p-1.5 rounded-full border border-emerald-700 shadow-lg cursor-pointer hover:bg-emerald-800"
                                        style={{ left: midX, top: midY }}
                                        onClick={() => setSelectedNode({...pcx, type: 'Peering Connection', name: pcx.id})}
                                    >
                                        <ArrowRightLeft className="w-3 h-3 text-emerald-400" />
                                    </div>
                                )
                            }
                            return null;
                        })}
                    </div>
                </div>
            </div>

            {/* Info Panel */}
            <div className="w-80 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Info className="w-4 h-4 text-blue-500" />
                        Network Details
                    </h3>
                </div>
                <div className="p-6 flex-1 overflow-y-auto">
                    {selectedNode ? (
                        <div className="space-y-4 animate-fade-in">
                            <div>
                                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">Resource Type</span>
                                <span className="text-sm font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded">{selectedNode.type}</span>
                            </div>
                            <div>
                                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">Name</span>
                                <p className="text-slate-800 font-medium">{selectedNode.name}</p>
                            </div>
                             <div>
                                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">ID</span>
                                <p className="text-slate-600 font-mono text-xs break-all">{selectedNode.id}</p>
                            </div>
                            {selectedNode.cidr && (
                                <div>
                                    <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">CIDR Block</span>
                                    <p className="text-slate-700 font-mono">{selectedNode.cidr}</p>
                                </div>
                            )}
                            {selectedNode.account && (
                                <div>
                                    <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-1">Account</span>
                                    <p className="text-slate-700">{selectedNode.account}</p>
                                </div>
                            )}
                            {selectedNode.connectedToTgw && (
                                <div className="p-3 bg-blue-50 rounded border border-blue-100 mt-2">
                                    <p className="text-xs text-blue-700 flex items-center gap-1">
                                        <Router className="w-3 h-3" />
                                        Attached to Transit Gateway
                                    </p>
                                </div>
                            )}
                            {selectedNode.requesterVpcId && (
                                <div className="p-3 bg-emerald-50 rounded border border-emerald-100 mt-2 text-xs text-emerald-800 space-y-1">
                                    <p><strong>Requester:</strong> {selectedNode.requesterVpcId}</p>
                                    <p><strong>Accepter:</strong> {selectedNode.accepterVpcId}</p>
                                    <p><strong>Status:</strong> {selectedNode.status}</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center text-slate-400 py-10">
                            <Cloud className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="text-sm">Select a node to view details</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
