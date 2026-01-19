
import React, { useMemo } from 'react';
import { AwsAccount, SecurityGroup, Ec2Instance } from '../types';
import { CheckCircle, AlertTriangle, AlertOctagon, Tag, Globe, Shield, LayoutGrid, Check } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface ComplianceCenterProps {
    data: AwsAccount[];
    securityGroups: SecurityGroup[];
    instances: Ec2Instance[];
}

interface Finding {
    id: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    category: 'Security' | 'Reliability' | 'Cost' | 'Operational';
    title: string;
    resource: string;
    resourceId: string;
    description: string;
}

export const ComplianceCenter: React.FC<ComplianceCenterProps> = ({ data, securityGroups, instances }) => {
    const { t } = useLanguage();

    const findings = useMemo(() => {
        const list: Finding[] = [];

        // 1. Check for Single-AZ VPCs (Reliability)
        data.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    const zones = new Set(vpc.subnets.map(s => s.az));
                    if (zones.size < 2 && vpc.subnets.length > 0) {
                        list.push({
                            id: `saz-${vpc.id}`,
                            severity: 'high',
                            category: 'Reliability',
                            title: 'Single-AZ VPC Detected',
                            resource: vpc.name || vpc.id,
                            resourceId: vpc.id,
                            description: `VPC has subnets in only ${zones.size} Availability Zone(s). Recommended: 2+ for High Availability.`
                        });
                    }
                });
            });
        });

        // 2. Unused Security Groups (Cost/Operational)
        const usedSgIds = new Set<string>();
        instances.forEach(i => i.securityGroups?.forEach(sg => usedSgIds.add(sg)));
        // Also add SGs referencing other SGs to avoid false positives on "logic groups"
        securityGroups.forEach(sg => {
            sg.inboundRules.forEach(r => {
                if (r.securityGroupId) usedSgIds.add(r.securityGroupId);
            });
        });

        securityGroups.forEach(sg => {
            if (!usedSgIds.has(sg.groupId) && !usedSgIds.has(sg.groupName)) {
                 list.push({
                    id: `usg-${sg.groupId}`,
                    severity: 'low',
                    category: 'Operational',
                    title: 'Unused Security Group',
                    resource: sg.groupName,
                    resourceId: sg.groupId,
                    description: 'Security Group is not attached to any EC2 instance or referenced by another rule.'
                });
            }
        });

        // 3. Public Subnets without Tags (Operational)
        data.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    vpc.subnets.forEach(sub => {
                        if (!sub.tags || Object.keys(sub.tags).length === 0) {
                             list.push({
                                id: `tag-${sub.id}`,
                                severity: 'medium',
                                category: 'Operational',
                                title: 'Untagged Subnet',
                                resource: sub.name || sub.id,
                                resourceId: sub.id,
                                description: 'Resource lacks tags, making cost allocation and automation difficult.'
                            });
                        }
                    });
                });
            });
        });

        // 4. Open Security Groups (Security) - Recalculated here for the dashboard view
        securityGroups.forEach(sg => {
            const hasOpenAll = sg.inboundRules.some(r => r.cidrIp === '0.0.0.0/0' && r.protocol === 'all');
            const hasOpenSSH = sg.inboundRules.some(r => r.cidrIp === '0.0.0.0/0' && (r.fromPort === 22 || r.toPort === 22));

            if (hasOpenAll) {
                 list.push({
                    id: `sec-all-${sg.groupId}`,
                    severity: 'critical',
                    category: 'Security',
                    title: 'Open Inbound Traffic',
                    resource: sg.groupName,
                    resourceId: sg.groupId,
                    description: 'Security Group allows all traffic (0.0.0.0/0) on all ports.'
                });
            } else if (hasOpenSSH) {
                 list.push({
                    id: `sec-ssh-${sg.groupId}`,
                    severity: 'high',
                    category: 'Security',
                    title: 'SSH Open to World',
                    resource: sg.groupName,
                    resourceId: sg.groupId,
                    description: 'Port 22 is open to 0.0.0.0/0. Use Session Manager or VPN instead.'
                });
            }
        });

        return list.sort((a, b) => {
            const severityWeight = { critical: 4, high: 3, medium: 2, low: 1 };
            return severityWeight[b.severity] - severityWeight[a.severity];
        });
    }, [data, securityGroups, instances]);

    const stats = {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        total: findings.length,
        score: Math.max(0, 100 - (findings.length * 5)) // Arbitrary score calculation
    };

    return (
        <div className="space-y-6">
            {/* Header / Score */}
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-lg p-8 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                        <CheckCircle className="w-8 h-8 text-emerald-400" />
                        {t('compTitle')}
                    </h2>
                    <p className="text-slate-300 mt-2 max-w-xl">
                        {t('compSubtitle')}
                    </p>
                </div>
                <div className="flex flex-col items-center bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10 min-w-[150px]">
                    <span className="text-sm font-medium text-slate-300 uppercase tracking-widest">{t('compScore')}</span>
                    <span className={`text-5xl font-bold mt-1 ${stats.score > 80 ? 'text-emerald-400' : stats.score > 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {stats.score}
                    </span>
                    <span className="text-xs text-slate-400 mt-1">{stats.total} {t('compIssues')}</span>
                </div>
            </div>

            {/* Findings List */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">{t('compFindings')}</h3>
                    <div className="flex gap-2">
                        {stats.critical > 0 && (
                            <span className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full border border-red-100">
                                <AlertOctagon className="w-3 h-3" /> {stats.critical} {t('compCritical')}
                            </span>
                        )}
                        {stats.high > 0 && (
                            <span className="flex items-center gap-1 text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-full border border-orange-100">
                                <AlertTriangle className="w-3 h-3" /> {stats.high} {t('compHigh')}
                            </span>
                        )}
                    </div>
                </div>

                <div className="divide-y divide-slate-100">
                    {findings.map(f => (
                        <div key={f.id} className="p-6 hover:bg-slate-50 transition-colors flex flex-col md:flex-row gap-4 items-start">
                            <div className="shrink-0 mt-1">
                                {f.severity === 'critical' && <AlertOctagon className="w-6 h-6 text-red-600" />}
                                {f.severity === 'high' && <AlertTriangle className="w-6 h-6 text-orange-500" />}
                                {f.severity === 'medium' && <AlertTriangle className="w-6 h-6 text-amber-500" />}
                                {f.severity === 'low' && <CheckCircle className="w-6 h-6 text-blue-500" />}
                            </div>
                            
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-1">
                                    <h4 className="text-sm font-bold text-slate-800">{f.title}</h4>
                                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                        f.severity === 'critical' ? 'bg-red-100 text-red-700' :
                                        f.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                                        f.severity === 'medium' ? 'bg-amber-100 text-amber-700' :
                                        'bg-blue-100 text-blue-700'
                                    }`}>
                                        {f.severity}
                                    </span>
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 uppercase font-medium">
                                        {f.category}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-600 mb-2">{f.description}</p>
                                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 bg-slate-50 w-fit px-2 py-1 rounded border border-slate-200">
                                    <span className="font-semibold text-slate-700">Resource:</span> {f.resource}
                                    <span className="text-slate-300">|</span>
                                    <span>{f.resourceId}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    {findings.length === 0 && (
                        <div className="p-12 text-center flex flex-col items-center text-slate-400">
                             <CheckCircle className="w-12 h-12 text-emerald-400 mb-4 opacity-50" />
                             <h4 className="text-lg font-bold text-slate-600">All Systems Compliant</h4>
                             <p>No issues found across your environment.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
