import React, { useState, useMemo } from 'react';
import { Ec2Instance } from '../types';
import { Search, Server, Monitor, Globe, Box, Power, PlayCircle, PauseCircle, XCircle, HelpCircle, Tag, Shield, Terminal, ChevronUp, ChevronDown, Copy, Check, ExternalLink, RotateCw, Activity, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface Ec2InventoryProps {
    data: Ec2Instance[];
}

export const Ec2Inventory: React.FC<Ec2InventoryProps> = ({ data }) => {
    const { t } = useLanguage();
    const [filterText, setFilterText] = useState('');
    const [groupBy, setGroupBy] = useState<'none' | 'region' | 'vpcId'>('none');
    const [archFilter, setArchFilter] = useState<string>('all');
    const [regionFilter, setRegionFilter] = useState<string>('all');
    const [accountFilter, setAccountFilter] = useState<string>('all');
    const [stateFilter, setStateFilter] = useState<string>('all');
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Extract available architectures from data
    const availableArchs = useMemo(() => {
        const archs = new Set(data.map(i => i.architecture));
        return Array.from(archs).sort();
    }, [data]);

    // Extract available regions from data
    const availableRegions = useMemo(() => {
        const regions = new Set(data.map(i => i.region));
        return Array.from(regions).sort();
    }, [data]);

    // Extract available accounts from data
    const availableAccounts = useMemo(() => {
        const accountMap = new Map<string, string>();
        data.forEach(i => {
            if (!accountMap.has(i.accountId)) {
                accountMap.set(i.accountId, i.accountName);
            }
        });
        return Array.from(accountMap.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [data]);

    // Extract available states
    const availableStates = useMemo(() => {
        const states = new Set(data.map(i => i.state));
        return Array.from(states).sort();
    }, [data]);

    // 1. Filter Data
    const filteredData = useMemo(() => {
        return data.filter(i => {
            // Text Filter
            const matchesText = !filterText || (
                i.name.toLowerCase().includes(filterText.toLowerCase()) ||
                i.instanceId.toLowerCase().includes(filterText.toLowerCase()) ||
                i.privateIp.includes(filterText.toLowerCase()) ||
                (i.publicIp && i.publicIp.includes(filterText.toLowerCase()))
            );

            // Filters
            const matchesArch = archFilter === 'all' || i.architecture === archFilter;
            const matchesRegion = regionFilter === 'all' || i.region === regionFilter;
            const matchesAccount = accountFilter === 'all' || i.accountId === accountFilter;
            const matchesState = stateFilter === 'all' || i.state === stateFilter;

            return matchesText && matchesArch && matchesRegion && matchesAccount && matchesState;
        });
    }, [data, filterText, archFilter, regionFilter, accountFilter, stateFilter]);

    // 2. Group Data (if enabled)
    const groupedData = useMemo(() => {
        if (groupBy === 'none') return null;

        return filteredData.reduce((acc, instance) => {
            const key = instance[groupBy] || 'Unknown';
            if (!acc[key]) acc[key] = [];
            acc[key].push(instance);
            return acc;
        }, {} as Record<string, Ec2Instance[]>);
    }, [filteredData, groupBy]);

    const selectedInstance = useMemo(() => data.find(i => i.instanceId === selectedId), [data, selectedId]);

    const renderTable = (instances: Ec2Instance[]) => (
        <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                        <th className="px-4 py-3">State</th>
                        <th className="px-4 py-3">Instance Name / ID</th>
                        <th className="px-4 py-3">Account</th>
                        <th className="px-4 py-3">Location</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">IP Addresses</th>
                        <th className="px-4 py-3">VPC</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {instances.map(instance => (
                        <tr 
                            key={instance.instanceId} 
                            onClick={() => setSelectedId(selectedId === instance.instanceId ? null : instance.instanceId)}
                            className={`cursor-pointer transition-all border-l-4 ${
                                selectedId === instance.instanceId 
                                ? 'bg-blue-50/60 border-l-blue-500 shadow-sm' 
                                : 'hover:bg-slate-50 border-l-transparent'
                            }`}
                        >
                            <td className="px-4 py-3">
                                <StatusBadge state={instance.state} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex flex-col">
                                    <span className={`font-semibold ${selectedId === instance.instanceId ? 'text-blue-900' : 'text-slate-800'}`}>{instance.name || '-'}</span>
                                    <span className="text-xs text-slate-500 font-mono">{instance.instanceId}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex flex-col">
                                    <span className="text-slate-700 font-medium truncate max-w-[120px]" title={instance.accountName}>{instance.accountName}</span>
                                    <span className="text-xs text-slate-400 font-mono">{instance.accountId}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-1.5 text-slate-700">
                                    <Globe className="w-3 h-3 text-slate-400" />
                                    <span>{instance.region}</span>
                                </div>
                                <span className="text-xs text-slate-400 pl-4.5">{instance.az}</span>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex flex-col gap-1">
                                    <span className="font-mono text-slate-700 text-xs bg-slate-100 px-1.5 py-0.5 rounded w-fit">
                                        {instance.type}
                                    </span>
                                    <div className="flex items-center gap-1 text-xs text-slate-500">
                                        {instance.platform === 'Windows' ? <Monitor className="w-3 h-3" /> : <Server className="w-3 h-3" />}
                                        {instance.platform}
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">
                                <div className="text-slate-700">{instance.privateIp}</div>
                                {instance.publicIp && <div className="text-blue-600">{instance.publicIp}</div>}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 font-mono">
                                {instance.vpcId}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                    <button title={t('actionConnect')} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" onClick={(e) => { e.stopPropagation(); alert(`Connecting to ${instance.instanceId}...`); }}>
                                        <Terminal className="w-4 h-4" />
                                    </button>
                                    <button title={instance.state === 'running' ? t('actionStop') : t('actionStart')} className="p-1.5 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors" onClick={(e) => { e.stopPropagation(); }}>
                                        <Power className="w-4 h-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-lg">
                    <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder={t('search')} 
                        value={filterText}
                        onChange={(e) => setFilterText(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-wrap">
                    
                    {/* Account Filter */}
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                         <ShieldCheck className="w-4 h-4 text-slate-500" />
                         <select
                            value={accountFilter}
                            onChange={(e) => setAccountFilter(e.target.value)}
                            className="bg-transparent text-sm text-slate-700 font-medium focus:outline-none cursor-pointer min-w-[120px] max-w-[200px]"
                         >
                            <option value="all">All Accounts</option>
                            {availableAccounts.map(acc => (
                                <option key={acc.id} value={acc.id}>{acc.name}</option>
                            ))}
                         </select>
                    </div>

                    {/* Region Filter */}
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                         <Globe className="w-4 h-4 text-slate-500" />
                         <select
                            value={regionFilter}
                            onChange={(e) => setRegionFilter(e.target.value)}
                            className="bg-transparent text-sm text-slate-700 font-medium focus:outline-none cursor-pointer min-w-[100px]"
                         >
                            <option value="all">All Regions</option>
                            {availableRegions.map(region => (
                                <option key={region} value={region}>{region}</option>
                            ))}
                         </select>
                    </div>

                     {/* State Filter */}
                     <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                         <Activity className="w-4 h-4 text-slate-500" />
                         <select
                            value={stateFilter}
                            onChange={(e) => setStateFilter(e.target.value)}
                            className="bg-transparent text-sm text-slate-700 font-medium focus:outline-none cursor-pointer min-w-[100px]"
                         >
                            <option value="all">All States</option>
                            {availableStates.map(state => (
                                <option key={state} value={state}>{state}</option>
                            ))}
                         </select>
                    </div>

                    <div className="hidden sm:block w-px h-6 bg-slate-200"></div>

                    {/* Group By */}
                    <div className="flex items-center gap-3">
                        <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button 
                                onClick={() => setGroupBy('none')}
                                className={`px-3 py-1.5 text-sm rounded-md transition-all ${groupBy === 'none' ? 'bg-white shadow-sm text-slate-900 font-medium' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                List
                            </button>
                            <button 
                                onClick={() => setGroupBy('region')}
                                className={`px-3 py-1.5 text-sm rounded-md transition-all ${groupBy === 'region' ? 'bg-white shadow-sm text-slate-900 font-medium' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                By Region
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Table */}
            <div className={`bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden transition-all duration-300 ${selectedInstance ? 'mb-[40vh]' : ''}`}>
                {filteredData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                        <Server className="w-12 h-12 mb-3 opacity-20" />
                        <p>No instances found matching your criteria.</p>
                    </div>
                ) : groupedData ? (
                    <div className="divide-y divide-slate-200">
                        {Object.entries(groupedData).map(([key, groupInstances]: [string, Ec2Instance[]]) => (
                            <div key={key} className="bg-slate-50/50">
                                <div className="px-4 py-3 bg-slate-100/80 border-b border-slate-200 flex items-center gap-2 sticky top-0">
                                    {groupBy === 'region' ? <Globe className="w-4 h-4 text-blue-600" /> : <Box className="w-4 h-4 text-purple-600" />}
                                    <span className="font-bold text-slate-800">{key}</span>
                                    <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-medium">{groupInstances.length}</span>
                                </div>
                                {renderTable(groupInstances)}
                            </div>
                        ))}
                    </div>
                ) : (
                    renderTable(filteredData)
                )}
            </div>
            
            <div className="text-center text-xs text-slate-400 mt-4 mb-16">
                Showing {filteredData.length} instances • Data refreshed from mock backend
            </div>

            {/* Detailed View Panel */}
            {selectedInstance && (
                <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] animate-slide-up z-50 flex flex-col h-[40vh]">
                     {/* Panel Header */}
                     <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                         <div className="flex items-center gap-4">
                             <StatusBadge state={selectedInstance.state} />
                             <div className="flex flex-col">
                                 <span className="font-bold text-slate-800 text-sm">{selectedInstance.name || 'Unnamed Instance'}</span>
                                 <span className="text-xs text-slate-500 font-mono">{selectedInstance.instanceId}</span>
                             </div>
                         </div>
                         <div className="flex items-center gap-3">
                             {selectedInstance.state === 'running' && (
                                <button className="flex items-center gap-2 bg-slate-800 text-white px-3 py-1.5 rounded-md text-xs hover:bg-slate-700 transition">
                                    <Terminal className="w-3 h-3" />
                                    {t('actionConnect')}
                                </button>
                             )}
                             <button 
                                onClick={() => setSelectedId(null)}
                                className="p-1.5 hover:bg-slate-200 rounded-md text-slate-500 transition-colors"
                                title="Close Panel"
                             >
                                 <ChevronDown className="w-5 h-5" />
                             </button>
                         </div>
                     </div>

                     {/* Panel Content */}
                     <div className="p-6 overflow-y-auto bg-slate-50/30 flex-1">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            
                            {/* Column 1: Overview */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                                    <Server className="w-3 h-3" /> Overview
                                </h4>
                                <div className="space-y-2">
                                    <DetailItem label="Account" value={selectedInstance.accountName} />
                                    <DetailItem label="Account ID" value={selectedInstance.accountId} copyable />
                                    <DetailItem label="Instance Type" value={selectedInstance.type} />
                                    <DetailItem label="Platform" value={selectedInstance.platform} />
                                    <DetailItem label="Architecture" value={selectedInstance.architecture} />
                                    <DetailItem label="Launch Time" value={new Date(selectedInstance.launchTime).toLocaleString()} />
                                    <DetailItem label="IAM Profile" value={selectedInstance.iamProfile} />
                                </div>
                            </div>

                            {/* Column 2: Networking */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                                    <Globe className="w-3 h-3" /> Networking
                                </h4>
                                <div className="space-y-2">
                                    <DetailItem label="VPC ID" value={selectedInstance.vpcId} copyable />
                                    <DetailItem label="Subnet ID" value={selectedInstance.subnetId} copyable />
                                    <DetailItem label="Availability Zone" value={selectedInstance.az} />
                                    <DetailItem label="Private IP" value={selectedInstance.privateIp} copyable />
                                    <DetailItem label="Public IP" value={selectedInstance.publicIp} copyable />
                                    <div className="pt-2">
                                        <span className="text-xs text-slate-500 block mb-1">Security Groups</span>
                                        <div className="flex flex-wrap gap-1">
                                            {selectedInstance.securityGroups?.length ? (
                                                selectedInstance.securityGroups.map(sg => (
                                                    <span key={sg} className="text-xs font-mono bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                        <Shield className="w-3 h-3 text-slate-400" />
                                                        {sg}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-xs text-slate-400 italic">No security groups attached</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Column 3: Tags */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                                    <Tag className="w-3 h-3" /> Tags
                                </h4>
                                <div className="flex flex-col gap-2">
                                    {selectedInstance.tags && Object.keys(selectedInstance.tags).length > 0 ? (
                                        Object.entries(selectedInstance.tags).map(([key, value]) => (
                                            <div key={key} className="flex text-xs border border-slate-200 rounded-md overflow-hidden bg-white">
                                                <span className="bg-slate-50 text-slate-600 px-2 py-1.5 font-medium border-r border-slate-200 min-w-[80px] max-w-[120px] truncate" title={key}>
                                                    {key}
                                                </span>
                                                <span className="px-2 py-1.5 text-slate-800 font-mono truncate max-w-[200px]" title={value}>
                                                    {value}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <span className="text-sm text-slate-400 italic">No tags associated with this instance.</span>
                                    )}
                                </div>
                            </div>

                        </div>
                     </div>
                </div>
            )}
        </div>
    );
};

const DetailItem = ({ label, value, copyable }: { label: string, value?: string, copyable?: boolean }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (value) {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (!value) return <div className="flex justify-between text-sm"><span className="text-slate-500">{label}</span><span className="text-slate-300 italic">N/A</span></div>;
    
    return (
        <div className="flex justify-between items-center text-sm group min-h-[24px]">
            <span className="text-slate-500 shrink-0">{label}</span>
            <div className="flex items-center gap-2 max-w-[70%]">
                <span className={`font-medium text-slate-800 text-right truncate ${copyable ? 'font-mono' : ''}`} title={value}>
                    {value}
                </span>
                {copyable && (
                    <button 
                        onClick={handleCopy}
                        className="text-slate-400 hover:text-blue-600 transition-colors opacity-0 group-hover:opacity-100"
                        title="Copy"
                    >
                        {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                )}
            </div>
        </div>
    );
};

const StatusBadge = ({ state }: { state: string }) => {
    const { t } = useLanguage();
    let styles = "bg-gray-100 text-gray-700";
    let icon = <HelpCircle className="w-3 h-3" />;
    let label = state;
    
    switch (state) {
        case 'running':
            styles = "bg-emerald-100 text-emerald-700 border-emerald-200";
            icon = <PlayCircle className="w-3 h-3 animate-pulse" />;
            label = t('lblRunning');
            break;
        case 'stopped':
            styles = "bg-red-50 text-red-700 border-red-200";
            icon = <PauseCircle className="w-3 h-3" />;
            label = t('lblStopped');
            break;
        case 'stopping':
            styles = "bg-orange-100 text-orange-700 border-orange-200";
            icon = <Power className="w-3 h-3" />;
            break;
        case 'pending':
            styles = "bg-blue-100 text-blue-700 border-blue-200";
            icon = <RotateCw className="w-3 h-3 animate-spin" />;
            break;
        case 'terminated':
            styles = "bg-slate-100 text-slate-500 border-slate-200";
            icon = <XCircle className="w-3 h-3" />;
            break;
    }

    return (
        <span className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border w-fit ${styles}`}>
            {icon}
            <span className="capitalize">{label}</span>
        </span>
    );
};
