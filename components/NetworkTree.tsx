import React, { useState, useMemo, useEffect } from 'react';
import { AwsAccount, AwsRegion, AwsVpc, AwsSubnet } from '../types';
import { getTotalIps } from '../utils/cidr';
import { ChevronRight, ChevronDown, Cloud, Server, Network, Layers, ShieldCheck, ShieldAlert, Search, X, AlertCircle, Share2, CornerDownRight, List, LayoutList, MapPin, Tag, Router } from 'lucide-react';

interface NetworkTreeProps {
  data: AwsAccount[];
  highlightIds?: string[];
}

interface BadgeProps {
    children: React.ReactNode;
    color: string;
}

const Badge: React.FC<BadgeProps> = ({ children, color }) => (
  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium border ${color}`}>
    {children}
  </span>
);

export const NetworkTree: React.FC<NetworkTreeProps> = ({ data, highlightIds = [] }) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'tree' | 'list'>('list');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  const toggle = (id: string) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isExpanded = (id: string) => !!expanded[id];

  // Auto-expand and highlight logic
  useEffect(() => {
    if (highlightIds.length === 0) return;

    const newExpanded: Record<string, boolean> = {};
    const idSet = new Set(highlightIds);

    data.forEach(account => {
        let accountHasMatch = false;
        if (idSet.has(account.id)) accountHasMatch = true;

        account.regions.forEach(region => {
            let regionHasMatch = false;
            const regionId = `${account.id}-${region.name}`;

            region.vpcs.forEach(vpc => {
                let vpcHasMatch = false;
                if (idSet.has(vpc.id)) vpcHasMatch = true;

                vpc.subnets.forEach(subnet => {
                    if (idSet.has(subnet.id)) vpcHasMatch = true;
                });

                if (vpcHasMatch) {
                    newExpanded[vpc.id] = true;
                    regionHasMatch = true;
                }
            });

            if (regionHasMatch) {
                newExpanded[regionId] = true;
                accountHasMatch = true;
            }
        });

        if (accountHasMatch) {
            newExpanded[account.id] = true;
        }
    });

    if (Object.keys(newExpanded).length > 0) {
        setExpanded(prev => ({ ...prev, ...newExpanded }));
    }
  }, [highlightIds, data]);

  // Extract available zones
  const availableZones = useMemo(() => {
      const zones = new Set<string>();
      data.forEach(acc => 
          acc.regions.forEach(reg => 
              reg.vpcs.forEach(vpc => 
                  vpc.subnets.forEach(sub => {
                      if (sub.az) zones.add(sub.az);
                  })
              )
          )
      );
      return Array.from(zones).sort();
  }, [data]);

  // Extract available tags (Keys only for simplicity in filter, but could be Key:Value)
  const availableTagKeys = useMemo(() => {
      const keys = new Set<string>();
      data.forEach(acc => 
          acc.regions.forEach(reg => 
            reg.vpcs.forEach(vpc => {
                if (vpc.tags) Object.keys(vpc.tags).forEach(k => keys.add(k));
                vpc.subnets.forEach(sub => {
                    if (sub.tags) Object.keys(sub.tags).forEach(k => keys.add(k));
                });
            })
          )
      );
      return Array.from(keys).sort();
  }, [data]);

  // Hierarchical filtering logic
  const filteredData = useMemo(() => {
    const lowerQuery = searchQuery.toLowerCase();

    return data.map(account => {
        // 1. Account Match?
        const accountMatches = account.name.toLowerCase().includes(lowerQuery) || account.id.includes(lowerQuery);
        
        // 2. Filter Regions
        const filteredRegions = account.regions.map(region => {
             const regionMatches = region.name.toLowerCase().includes(lowerQuery);
             
             // 3. Filter VPCs
             const filteredVpcs = region.vpcs.map(vpc => {
                 const vpcMatches = vpc.name.toLowerCase().includes(lowerQuery) || 
                                    vpc.id.toLowerCase().includes(lowerQuery) || 
                                    vpc.primaryCidr.includes(lowerQuery);
                 
                 // TAG FILTER LOGIC
                 const vpcHasTag = selectedTag === 'all' || (vpc.tags && vpc.tags.hasOwnProperty(selectedTag));

                 // 4. Filter Subnets based on Zone AND Text AND Tags
                 const subnetsInZone = vpc.subnets.filter(s => {
                     const matchZone = selectedZone === 'all' || s.az === selectedZone;
                     const matchTag = selectedTag === 'all' || (s.tags && s.tags.hasOwnProperty(selectedTag));
                     // If VPC has the tag, we show all subnets (context). If VPC doesn't, we check if subnet has tag.
                     // But if user filters by Tag, usually they want resources with that tag.
                     // Logic: Show subnet if (VPC has tag OR Subnet has tag) AND (Zone Matches)
                     const effectiveTagMatch = vpcHasTag || matchTag; 
                     return matchZone && effectiveTagMatch;
                 });
                 
                 if (selectedZone !== 'all' && subnetsInZone.length === 0) return null;
                 if (selectedTag !== 'all' && !vpcHasTag && subnetsInZone.length === 0) return null;

                 // Now filter those subnets by TEXT
                 const subnetsMatchingText = subnetsInZone.filter(subnet => 
                     subnet.name.toLowerCase().includes(lowerQuery) || 
                     subnet.id.toLowerCase().includes(lowerQuery) ||
                     subnet.cidr.includes(lowerQuery)
                 );
                 
                 // Decision Logic:
                 if (vpcMatches) {
                     return { ...vpc, subnets: subnetsInZone };
                 } 
                 
                 if (subnetsMatchingText.length > 0) {
                     return { ...vpc, subnets: subnetsMatchingText };
                 }

                 return null;
             }).filter((v): v is AwsVpc => v !== null);

             if (regionMatches && filteredVpcs.length > 0) return { ...region, vpcs: filteredVpcs };
             if (filteredVpcs.length > 0) return { ...region, vpcs: filteredVpcs }; 
             return null;
        }).filter((r): r is AwsRegion => r !== null);

        if (accountMatches && filteredRegions.length > 0) return { ...account, regions: filteredRegions };
        if (filteredRegions.length > 0) return { ...account, regions: filteredRegions }; 
        return null;
    }).filter((a): a is AwsAccount => a !== null);
  }, [data, searchQuery, selectedZone, selectedTag]);

  // Flatten logic for List View
  const flatVpcs = useMemo(() => {
    const vpcs: { account: AwsAccount; region: AwsRegion; vpc: AwsVpc }[] = [];
    filteredData.forEach(account => {
        account.regions.forEach(region => {
            region.vpcs.forEach(vpc => {
                vpcs.push({ account, region, vpc });
            });
        });
    });
    return vpcs;
  }, [filteredData]);

  return (
    <div className="w-full bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[800px]">
        {/* Header with Search */}
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 space-y-3 shrink-0 flex items-center justify-between flex-wrap gap-4">
             <div className="flex flex-col">
                <div className="flex items-center gap-2">
                     <Network className="w-4 h-4 text-slate-700" /> 
                     <h2 className="font-semibold text-slate-700">Network Hierarchy</h2>
                </div>
                {highlightIds.length > 0 && (
                    <span className="text-xs text-red-500 font-medium flex items-center gap-1 mt-0.5">
                        <AlertCircle className="w-3 h-3" /> {highlightIds.length} Conflicts Highlighted
                    </span>
                )}
            </div>
            
            <div className="flex items-center gap-3 flex-wrap">
                {/* View Mode Toggle */}
                <div className="flex bg-slate-200 p-0.5 rounded-lg">
                    <button
                        onClick={() => setViewMode('tree')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'tree' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                        title="Tree View"
                    >
                        <LayoutList className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                        title="List View"
                    >
                        <List className="w-4 h-4" />
                    </button>
                </div>

                {/* Tag Filter */}
                <div className="relative">
                    <Tag className="absolute left-2.5 top-2 w-4 h-4 text-slate-500" />
                    <select 
                        value={selectedTag}
                        onChange={(e) => setSelectedTag(e.target.value)}
                        className="appearance-none bg-white border border-slate-300 hover:border-slate-400 text-slate-700 py-1.5 pl-9 pr-8 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer min-w-[120px]"
                    >
                        <option value="all">All Tags</option>
                        {availableTagKeys.map(t => (
                            <option key={t} value={t}>{t}</option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>

                {/* Zone Filter */}
                <div className="relative">
                    <MapPin className="absolute left-2.5 top-2 w-4 h-4 text-slate-500" />
                    <select 
                        value={selectedZone}
                        onChange={(e) => setSelectedZone(e.target.value)}
                        className="appearance-none bg-white border border-slate-300 hover:border-slate-400 text-slate-700 py-1.5 pl-9 pr-8 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer min-w-[140px]"
                    >
                        <option value="all">All Zones</option>
                        {availableZones.map(z => (
                            <option key={z} value={z}>{z}</option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>

                {/* Search */}
                <div className="relative w-64">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search resources..."
                        className="w-full pl-8 pr-8 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
                    />
                    <Search className="absolute left-2.5 top-2 w-4 h-4 text-slate-400" />
                    {searchQuery && (
                        <button 
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>

      {/* Scrollable Content */}
      <div className="p-2 overflow-y-auto flex-1 bg-slate-50/30">
        {filteredData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                <Search className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm">No matching resources found.</p>
            </div>
        ) : viewMode === 'list' ? (
             <div className="overflow-x-auto">
                 <table className="min-w-full text-left text-sm">
                     <thead className="bg-slate-100 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                         <tr>
                             <th className="px-4 py-3">Account</th>
                             <th className="px-4 py-3">Region</th>
                             <th className="px-4 py-3">VPC</th>
                             <th className="px-4 py-3">CIDR</th>
                             <th className="px-4 py-3">Subnets</th>
                         </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 bg-white">
                         {flatVpcs.map(({ account, region, vpc }) => (
                             <FlatVpcRow 
                                 key={vpc.id} 
                                 account={account} 
                                 region={region} 
                                 vpc={vpc} 
                                 highlightIds={highlightIds} 
                             />
                         ))}
                     </tbody>
                 </table>
             </div>
        ) : (
            filteredData.map((account) => (
                <AccountRow 
                    key={account.id} 
                    account={account} 
                    isExpanded={isExpanded} 
                    toggle={toggle} 
                    highlightIds={highlightIds} 
                />
            ))
        )}
      </div>
    </div>
  );
};

interface RowProps {
    highlightIds: string[];
    isExpanded: (id: string) => boolean;
    toggle: (id: string) => void;
}

const TagBadge = ({ tags }: { tags?: Record<string, string> }) => {
    if (!tags || Object.keys(tags).length === 0) return null;
    return (
        <div className="flex gap-1 flex-wrap mt-1">
            {Object.entries(tags).map(([k, v]) => (
                <span key={k} className="text-[9px] bg-slate-100 border border-slate-200 text-slate-600 px-1 rounded flex items-center" title={`${k}: ${v}`}>
                    <span className="font-semibold mr-1">{k}:</span>{v}
                </span>
            ))}
        </div>
    )
}

const FlatVpcRow: React.FC<{ account: AwsAccount, region: AwsRegion, vpc: AwsVpc, highlightIds: string[] }> = ({ account, region, vpc, highlightIds }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const isHighlighted = highlightIds.includes(vpc.id);

    return (
        <>
            <tr className={`hover:bg-slate-50 transition-colors ${isHighlighted ? 'bg-red-50' : ''}`}>
                <td className="px-4 py-3 align-top">
                    <div className="flex flex-col">
                        <span className="font-medium text-slate-700">{account.name}</span>
                        <span className="text-xs text-slate-400 font-mono">{account.id}</span>
                    </div>
                </td>
                <td className="px-4 py-3 text-slate-600 align-top">{region.name}</td>
                <td className="px-4 py-3 align-top">
                    <div className="flex items-start gap-2 cursor-pointer group" onClick={() => setIsExpanded(!isExpanded)}>
                         <div className="mt-1">
                            {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                         </div>
                         <div className="flex flex-col">
                             <span className={`font-semibold ${isHighlighted ? 'text-red-900' : 'text-slate-800'} group-hover:text-blue-600`}>{vpc.name || 'Unnamed'}</span>
                             <span className={`text-xs font-mono ${isHighlighted ? 'text-red-500' : 'text-slate-500'}`}>{vpc.id}</span>
                             <TagBadge tags={vpc.tags} />
                             {/* Gateway Indicators */}
                             {vpc.gateways && vpc.gateways.length > 0 && (
                                 <div className="flex gap-1 mt-1">
                                     {vpc.gateways.map(gw => (
                                         <span key={gw.id} className={`text-[9px] px-1 rounded border ${gw.type === 'igw' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                                             {gw.type.toUpperCase()}
                                         </span>
                                     ))}
                                 </div>
                             )}
                         </div>
                    </div>
                </td>
                <td className="px-4 py-3 font-mono text-slate-700 align-top">{vpc.primaryCidr}</td>
                <td className="px-4 py-3 align-top">
                    <Badge color="bg-slate-100 text-slate-600 border-slate-200">{vpc.subnets.length}</Badge>
                </td>
            </tr>
            {isExpanded && (
                <tr className="bg-slate-50/50">
                    <td colSpan={5} className="px-4 py-2 border-b border-slate-100">
                        <div className="ml-12 border-l-2 border-slate-200 pl-4 py-2">
                             <div className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Subnets</div>
                             {vpc.subnets.length > 0 ? (
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                     {vpc.subnets.map(subnet => {
                                        const isShared = subnet.ownerId !== account.id;
                                        const isSubnetHighlighted = highlightIds.includes(subnet.id);

                                        let cardClass = 'bg-white border-slate-200';
                                        if (isSubnetHighlighted) {
                                            cardClass = 'bg-red-50 border-red-200';
                                        } else if (isShared) {
                                             cardClass = 'bg-[linear-gradient(45deg,transparent_25%,rgba(249,115,22,0.05)_25%,rgba(249,115,22,0.05)_50%,transparent_50%,transparent_75%,rgba(249,115,22,0.05)_75%,rgba(249,115,22,0.05)_100%)] bg-[length:10px_10px] border-orange-200';
                                        }

                                        return (
                                            <div key={subnet.id} className={`flex flex-col p-2 rounded border text-sm ${cardClass}`}>
                                                 <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2 overflow-hidden">
                                                        {isShared ? <CornerDownRight className="w-3 h-3 text-orange-500 flex-shrink-0" /> : <Server className="w-3 h-3 text-slate-400 flex-shrink-0" />}
                                                        <div className="flex flex-col truncate">
                                                            <div className="flex items-center gap-1">
                                                                <span className={`font-medium truncate ${isShared ? 'text-orange-900' : 'text-slate-700'}`} title={subnet.name}>{subnet.name || '-'}</span>
                                                                {isShared && <Share2 className="w-3 h-3 text-orange-400" />}
                                                            </div>
                                                            <div className="flex gap-2 text-[10px] text-slate-400 font-mono">
                                                                <span>{subnet.id}</span>
                                                                <span className="text-slate-300">|</span>
                                                                <span>{subnet.az}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <span className="font-mono text-xs text-slate-600 flex-shrink-0 ml-2">{subnet.cidr}</span>
                                                 </div>
                                                 {subnet.tags && Object.keys(subnet.tags).length > 0 && (
                                                     <div className="mt-1 pl-5">
                                                         <TagBadge tags={subnet.tags} />
                                                     </div>
                                                 )}
                                            </div>
                                        )
                                     })}
                                 </div>
                             ) : (
                                 <span className="text-sm text-slate-400 italic">No subnets found.</span>
                             )}
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
};

const AccountRow: React.FC<{ account: AwsAccount } & RowProps> = ({ account, isExpanded, toggle, highlightIds }) => {
    const open = isExpanded(account.id);
    const isHighlighted = highlightIds.includes(account.id);
    
    return (
        <div className="mb-1">
            <div 
                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                    isHighlighted ? 'bg-red-50 ring-1 ring-red-300' : 'hover:bg-slate-50'
                }`}
                onClick={() => toggle(account.id)}
            >
                {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                <ShieldCheck className={`w-4 h-4 ${isHighlighted ? 'text-red-600' : 'text-blue-600'}`} />
                <span className={`font-semibold ${isHighlighted ? 'text-red-900' : 'text-slate-800'}`}>{account.name}</span>
                <span className={`text-xs font-mono ${isHighlighted ? 'text-red-500' : 'text-slate-400'}`}>({account.id})</span>
            </div>
            {open && (
                <div className="pl-6 border-l-2 border-slate-100 ml-4">
                    {account.regions.map(region => (
                        <RegionRow 
                            key={region.name} 
                            region={region} 
                            accountId={account.id} 
                            isExpanded={isExpanded} 
                            toggle={toggle} 
                            highlightIds={highlightIds}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const RegionRow: React.FC<{ region: AwsRegion, accountId: string } & RowProps> = ({ region, accountId, isExpanded, toggle, highlightIds }) => {
    const id = `${accountId}-${region.name}`;
    const open = isExpanded(id);
    
    return (
        <div className="mb-1">
             <div 
                className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded cursor-pointer"
                onClick={() => toggle(id)}
            >
                {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                <Cloud className="w-4 h-4 text-amber-500" />
                <span className="font-medium text-slate-700">{region.name}</span>
                <Badge color="bg-amber-50 text-amber-700 border-amber-200">{region.vpcs.length} VPCs</Badge>
            </div>
            {open && (
                 <div className="pl-6 border-l-2 border-slate-100 ml-4">
                    {region.vpcs.map(vpc => (
                        <VpcRow 
                            key={vpc.id} 
                            vpc={vpc} 
                            accountId={accountId} 
                            isExpanded={isExpanded} 
                            toggle={toggle} 
                            highlightIds={highlightIds}
                        />
                    ))}
                 </div>
            )}
        </div>
    );
};

const VpcRow: React.FC<{ vpc: AwsVpc, accountId: string } & RowProps> = ({ vpc, accountId, isExpanded, toggle, highlightIds }) => {
    const id = vpc.id;
    const open = isExpanded(id);
    const isHighlighted = highlightIds.includes(vpc.id);

    return (
        <div className="mb-1">
             <div 
                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                     isHighlighted ? 'bg-red-50 ring-1 ring-red-300' : 'hover:bg-slate-50'
                }`}
                onClick={() => toggle(id)}
            >
                {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                <Layers className={`w-4 h-4 ${isHighlighted ? 'text-red-600' : 'text-purple-600'}`} />
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                         <span className={`font-medium ${isHighlighted ? 'text-red-900' : 'text-slate-700'}`}>{vpc.name || vpc.id}</span>
                         <span className="text-xs font-mono bg-purple-100 text-purple-700 px-1.5 rounded">{vpc.primaryCidr}</span>
                         {vpc.isDefault && <Badge color="bg-gray-100 text-gray-600 border-gray-200">Default</Badge>}
                    </div>
                    {/* Tags in Tree View */}
                    <TagBadge tags={vpc.tags} />
                </div>
                
                {isHighlighted && <AlertCircle className="w-4 h-4 text-red-500 ml-auto" />}
            </div>
             {open && (
                 <div className="pl-6 border-l-2 border-slate-100 ml-4">
                    <table className="min-w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold">
                            <tr>
                                <th className="px-3 py-2">Subnet Name / ID</th>
                                <th className="px-3 py-2">CIDR</th>
                                <th className="px-3 py-2">AZ</th>
                                <th className="px-3 py-2 w-32">IP Usage</th>
                                <th className="px-3 py-2">Attributes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {vpc.subnets.map(subnet => {
                                const isShared = subnet.ownerId !== accountId;
                                const isSubnetHighlighted = highlightIds.includes(subnet.id);
                                const totalIps = getTotalIps(subnet.cidr);
                                const usedIps = totalIps - subnet.availableIps;
                                const usagePercent = totalIps > 0 ? (usedIps / totalIps) * 100 : 0;
                                
                                let barColor = 'bg-emerald-500';
                                if (usagePercent > 90) barColor = 'bg-red-500';
                                else if (usagePercent > 75) barColor = 'bg-amber-500';
                                
                                // Determine row background: Conflict Red > Shared Stripe > Normal
                                let rowClass = 'hover:bg-slate-50';
                                if (isSubnetHighlighted) {
                                    rowClass = 'bg-red-50';
                                } else if (isShared) {
                                    // Use a subtle striped background for shared subnets
                                    rowClass = 'bg-[linear-gradient(45deg,transparent_25%,rgba(249,115,22,0.05)_25%,rgba(249,115,22,0.05)_50%,transparent_50%,transparent_75%,rgba(249,115,22,0.05)_75%,rgba(249,115,22,0.05)_100%)] bg-[length:10px_10px] hover:bg-orange-50/30';
                                }

                                return (
                                    <tr 
                                        key={subnet.id} 
                                        className={`group ${rowClass} transition-colors`}
                                    >
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-2">
                                                {isShared ? (
                                                    <CornerDownRight className="w-3 h-3 text-orange-400" />
                                                ) : (
                                                    <Server className={`w-3 h-3 ${isSubnetHighlighted ? 'text-red-500' : 'text-slate-400'}`} />
                                                )}
                                                
                                                <div className="flex flex-col">
                                                    <span className={`font-medium flex items-center gap-1 ${isSubnetHighlighted ? 'text-red-900' : 'text-slate-700'}`}>
                                                        {subnet.name || '-'}
                                                        {isShared && (
                                                            <div title={`Shared from Account: ${subnet.ownerId}`} className="cursor-help">
                                                                <Share2 className="w-3 h-3 text-orange-500" />
                                                            </div>
                                                        )}
                                                    </span>
                                                    <span className={`text-[10px] font-mono ${isSubnetHighlighted ? 'text-red-500' : 'text-slate-400'}`}>{subnet.id}</span>
                                                    <TagBadge tags={subnet.tags} />
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`px-3 py-2 font-mono ${isSubnetHighlighted ? 'text-red-700 font-bold' : 'text-slate-600'}`}>{subnet.cidr}</td>
                                        <td className="px-3 py-2 text-slate-600">{subnet.az}</td>
                                        <td className="px-3 py-2">
                                            <div className="w-32">
                                                <div className="flex justify-between text-[10px] mb-1">
                                                     <span className="text-slate-600 font-medium">{subnet.availableIps} free</span>
                                                     <span className="text-slate-500 font-medium">{Math.round(usagePercent)}% Used</span>
                                                </div>
                                                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`h-1.5 rounded-full ${barColor} transition-all duration-500`} style={{ width: `${usagePercent}%` }}></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2">
                                            {isShared && (
                                                <Badge color="bg-orange-50 text-orange-700 border-orange-200 flex items-center gap-1">
                                                    <ShieldAlert className="w-3 h-3" /> 
                                                    <span title={`This subnet is shared from account ${subnet.ownerId}`}>Shared Resource</span>
                                                </Badge>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                 </div>
            )}
        </div>
    )
}
