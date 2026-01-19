
import React, { useState, useEffect, useRef } from 'react';
import { Search, Command, ArrowRight, Server, Cloud, Layers, Shield } from 'lucide-react';
import { Ec2Instance, AwsAccount } from '../types';

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    data: AwsAccount[];
    instances: Ec2Instance[];
    onNavigate: (view: string, id?: string) => void;
}

interface SearchResult {
    id: string;
    title: string;
    subtitle: string;
    type: 'EC2' | 'VPC' | 'Subnet' | 'View';
    viewTarget: string;
    icon: React.ReactNode;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, data, instances, onNavigate }) => {
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus when opened
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
            setQuery('');
            setSelectedIndex(0);
        }
    }, [isOpen]);

    // Build Search Index
    const results: SearchResult[] = React.useMemo(() => {
        if (!query) return [];
        const lowerQ = query.toLowerCase();
        const list: SearchResult[] = [];

        // 1. Static Views
        const views = [
            { name: 'Dashboard', id: 'dashboard' },
            { name: 'Topology Map', id: 'topology' },
            { name: 'Connectivity Matrix', id: 'matrix' },
            { name: 'Compliance Center', id: 'compliance' },
            { name: 'EC2 Inventory', id: 'inventory' },
            { name: 'Security Auditor', id: 'security' },
            { name: 'IAM Policy Visualizer', id: 'iam' },
            { name: 'S3 Storage Lens', id: 's3' },
            { name: 'Cost Estimator', id: 'cost' },
        ];
        
        views.forEach(v => {
            if (v.name.toLowerCase().includes(lowerQ)) {
                list.push({
                    id: v.id,
                    title: v.name,
                    subtitle: 'Switch View',
                    type: 'View',
                    viewTarget: v.id,
                    icon: <Layers className="w-4 h-4" />
                });
            }
        });

        // 2. EC2 Instances
        instances.forEach(i => {
            if (i.name.toLowerCase().includes(lowerQ) || i.instanceId.toLowerCase().includes(lowerQ) || i.privateIp.includes(lowerQ)) {
                list.push({
                    id: i.instanceId,
                    title: i.name,
                    subtitle: `${i.instanceId} • ${i.privateIp}`,
                    type: 'EC2',
                    viewTarget: 'inventory',
                    icon: <Server className="w-4 h-4" />
                });
            }
        });

        // 3. VPCs & Subnets
        data.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    if (vpc.name.toLowerCase().includes(lowerQ) || vpc.id.includes(lowerQ)) {
                        list.push({
                            id: vpc.id,
                            title: vpc.name,
                            subtitle: `VPC • ${vpc.id} • ${acc.name}`,
                            type: 'VPC',
                            viewTarget: 'atlas',
                            icon: <Cloud className="w-4 h-4" />
                        });
                    }
                    vpc.subnets.forEach(sub => {
                         if (sub.name.toLowerCase().includes(lowerQ) || sub.id.includes(lowerQ) || sub.cidr.includes(lowerQ)) {
                            list.push({
                                id: sub.id,
                                title: sub.name,
                                subtitle: `Subnet • ${sub.cidr} • ${vpc.name}`,
                                type: 'Subnet',
                                viewTarget: 'atlas',
                                icon: <Layers className="w-4 h-4" />
                            });
                        }
                    });
                });
            });
        });

        return list.slice(0, 10); // Limit results
    }, [query, data, instances]);

    // Keyboard Navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev + 1) % results.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (results[selectedIndex]) {
                    handleSelect(results[selectedIndex]);
                }
            } else if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, results, selectedIndex]);

    const handleSelect = (item: SearchResult) => {
        onNavigate(item.viewTarget, item.type === 'View' ? undefined : item.id);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={onClose} />
            
            <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden relative animate-fade-in-up ring-1 ring-slate-900/5">
                <div className="flex items-center px-4 border-b border-slate-100 py-3">
                    <Search className="w-5 h-5 text-slate-400 mr-3" />
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search resources (EC2, VPC, Subnet) or switch views..."
                        className="w-full bg-transparent text-lg text-slate-800 placeholder:text-slate-400 focus:outline-none"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                    <div className="hidden sm:flex gap-1">
                        <kbd className="hidden sm:inline-block px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs text-slate-500 font-sans">Esc</kbd>
                    </div>
                </div>

                <div className="max-h-[60vh] overflow-y-auto">
                    {results.length > 0 ? (
                        <div className="py-2">
                            {results.map((result, idx) => (
                                <div
                                    key={`${result.id}-${idx}`}
                                    className={`px-4 py-3 flex items-center gap-3 cursor-pointer ${idx === selectedIndex ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                                    onClick={() => handleSelect(result)}
                                    onMouseEnter={() => setSelectedIndex(idx)}
                                >
                                    <div className={`p-2 rounded-lg ${idx === selectedIndex ? 'bg-blue-200 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                                        {result.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <span className={`font-medium truncate ${idx === selectedIndex ? 'text-blue-900' : 'text-slate-700'}`}>
                                                {result.title}
                                            </span>
                                            <span className={`text-xs px-1.5 rounded font-medium ${idx === selectedIndex ? 'bg-blue-200 text-blue-800' : 'bg-slate-100 text-slate-500'}`}>
                                                {result.type}
                                            </span>
                                        </div>
                                        <div className={`text-xs truncate ${idx === selectedIndex ? 'text-blue-600' : 'text-slate-400'}`}>
                                            {result.subtitle}
                                        </div>
                                    </div>
                                    {idx === selectedIndex && <ArrowRight className="w-4 h-4 text-blue-500" />}
                                </div>
                            ))}
                        </div>
                    ) : query ? (
                        <div className="py-12 text-center text-slate-400">
                            <p>No results found for "{query}"</p>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-slate-400">
                            <Command className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="text-sm">Type to search across your entire AWS environment.</p>
                        </div>
                    )}
                </div>
                
                <div className="bg-slate-50 px-4 py-2 text-xs text-slate-400 border-t border-slate-100 flex justify-between">
                    <span>Pro Tip: Use arrow keys to navigate</span>
                    <span>AWS Architect Pro v5.2</span>
                </div>
            </div>
        </div>
    );
};
