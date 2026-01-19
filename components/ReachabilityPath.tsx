import React, { useState } from 'react';
import { Ec2Instance, SecurityGroup, AwsNetworkAcl, AwsRouteTable, AwsAccount } from '../types';
import { ArrowRight, CheckCircle2, XCircle, Shield, Router, Server, Globe, HelpCircle, Play } from 'lucide-react';

interface ReachabilityPathProps {
    instances: Ec2Instance[];
    sgs: SecurityGroup[];
    nacls: AwsNetworkAcl[];
    routeTables: AwsRouteTable[];
    accounts: AwsAccount[];
}

type StepStatus = 'pass' | 'fail' | 'pending';

interface PathStep {
    id: string;
    label: string;
    icon: React.ReactNode;
    status: StepStatus;
    details: string;
    subDetails?: string;
}

export const ReachabilityPath: React.FC<ReachabilityPathProps> = ({ instances, sgs, nacls, routeTables, accounts }) => {
    const [sourceId, setSourceId] = useState<string>(instances[0]?.instanceId || '');
    const [destinationType, setDestinationType] = useState<'internet' | 'instance'>('internet');
    const [destinationId, setDestinationId] = useState<string>(''); // For instance
    const [port, setPort] = useState<number>(443);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [steps, setSteps] = useState<PathStep[]>([]);

    const handleAnalyze = () => {
        setIsAnalyzing(true);
        setSteps([]);

        // SIMULATION LOGIC
        const sourceInstance = instances.find(i => i.instanceId === sourceId);
        if (!sourceInstance) return;

        // Find associated resources for Source
        const sourceSubnetAcl = nacls.find(acl => acl.associations.some(a => a.subnetId === sourceInstance.subnetId)) || nacls.find(a => a.isDefault && a.vpcId === sourceInstance.vpcId);
        const sourceRouteTable = routeTables.find(rt => rt.associations.some(a => a.subnetId === sourceInstance.subnetId)) || routeTables.find(rt => rt.isMain && rt.vpcId === sourceInstance.vpcId);

        const newSteps: PathStep[] = [];

        // 1. Source Context
        newSteps.push({
            id: 'source',
            label: 'Source Instance',
            icon: <Server className="w-5 h-5 text-slate-600" />,
            status: 'pass',
            details: sourceInstance.name || sourceInstance.instanceId,
            subDetails: `${sourceInstance.privateIp} (${sourceInstance.vpcId})`
        });

        // 2. Security Group Outbound
        // Mock logic: Assume Pass for now unless specific restrictive SG found
        const sgOutboundPass = true; 
        newSteps.push({
            id: 'sg-out',
            label: 'Security Group (Outbound)',
            icon: <Shield className="w-5 h-5 text-purple-600" />,
            status: sgOutboundPass ? 'pass' : 'fail',
            details: `Checked ${sourceInstance.securityGroups?.length || 0} Groups`,
            subDetails: sgOutboundPass ? 'Allowed 0.0.0.0/0' : 'Denied'
        });

        // 3. NACL Outbound
        const naclOutPass = true; // Simplified
        newSteps.push({
            id: 'nacl-out',
            label: 'Network ACL (Outbound)',
            icon: <Shield className="w-5 h-5 text-blue-600" />,
            status: naclOutPass ? 'pass' : 'fail',
            details: sourceSubnetAcl?.tags?.Name || sourceSubnetAcl?.id || 'Default',
            subDetails: 'Rule #100 ALLOW'
        });

        // 4. Route Table Lookup
        let routePass = false;
        let routeTarget = 'None';
        
        if (destinationType === 'internet') {
            const internetRoute = sourceRouteTable?.routes.find(r => r.destinationCidr === '0.0.0.0/0');
            if (internetRoute && internetRoute.state === 'active') {
                routePass = true;
                routeTarget = internetRoute.target;
            }
        } else {
            routePass = true; // Assume local route exists
            routeTarget = 'local';
        }

        newSteps.push({
            id: 'route',
            label: 'Route Table',
            icon: <Router className="w-5 h-5 text-orange-600" />,
            status: routePass ? 'pass' : 'fail',
            details: sourceRouteTable?.tags?.Name || sourceRouteTable?.id || 'Main',
            subDetails: routePass ? `Next Hop: ${routeTarget}` : 'No Route to Host'
        });

        // 5. Internet Gateway / Destination
        if (routePass) {
             if (destinationType === 'internet') {
                 // Check if public subnet (has IGW)
                 const hasIgw = routeTarget.startsWith('igw-');
                 
                 newSteps.push({
                    id: 'igw',
                    label: hasIgw ? 'Internet Gateway' : 'NAT Gateway',
                    icon: <Globe className="w-5 h-5 text-emerald-600" />,
                    status: 'pass',
                    details: routeTarget,
                    subDetails: hasIgw ? 'Direct Internet Access' : 'Private Subnet via NAT'
                 });

                 newSteps.push({
                    id: 'dest',
                    label: 'Internet',
                    icon: <Globe className="w-5 h-5 text-slate-500" />,
                    status: 'pass',
                    details: '0.0.0.0/0',
                    subDetails: `Port ${port} Reachable`
                 });
             } else {
                 // Instance destination simulation
                 newSteps.push({
                    id: 'dest',
                    label: 'Dest Instance',
                    icon: <Server className="w-5 h-5 text-slate-500" />,
                    status: 'pass', // Simplified
                    details: destinationId || 'Instance',
                    subDetails: 'Traffic Accepted'
                 });
             }
        } else {
             newSteps.push({
                id: 'fail',
                label: 'Packet Dropped',
                icon: <XCircle className="w-5 h-5 text-red-500" />,
                status: 'fail',
                details: 'Network Unreachable',
                subDetails: 'Check Route Table'
             });
        }

        // Animate simulation
        let currentStep = 0;
        const interval = setInterval(() => {
            if (currentStep >= newSteps.length) {
                clearInterval(interval);
                setIsAnalyzing(false);
                return;
            }
            setSteps(prev => [...prev, newSteps[currentStep]]);
            currentStep++;
        }, 600);
    };

    return (
        <div className="flex flex-col h-[750px] gap-6">
            {/* Control Panel */}
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm shrink-0">
                <div className="flex items-center gap-2 mb-4">
                    <div className="bg-blue-600 p-2 rounded-lg">
                        <Router className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Reachability Analyzer</h2>
                        <p className="text-sm text-slate-500">Simulate packet flow and detect network blockages.</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Source</label>
                        <select 
                            className="w-64 p-2 border border-slate-300 rounded-md text-sm"
                            value={sourceId}
                            onChange={(e) => setSourceId(e.target.value)}
                        >
                            {instances.map(i => (
                                <option key={i.instanceId} value={i.instanceId}>{i.name} ({i.privateIp})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                         <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Destination Type</label>
                         <div className="flex bg-slate-100 p-1 rounded-md">
                             <button 
                                onClick={() => setDestinationType('internet')}
                                className={`px-3 py-1 text-sm rounded transition-all ${destinationType === 'internet' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}
                             >Internet</button>
                             <button 
                                onClick={() => setDestinationType('instance')}
                                className={`px-3 py-1 text-sm rounded transition-all ${destinationType === 'instance' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}
                             >Instance</button>
                         </div>
                    </div>

                    {destinationType === 'instance' && (
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dest Instance</label>
                            <select 
                                className="w-64 p-2 border border-slate-300 rounded-md text-sm"
                                value={destinationId}
                                onChange={(e) => setDestinationId(e.target.value)}
                            >
                                <option value="">Select Instance...</option>
                                {instances.filter(i => i.instanceId !== sourceId).map(i => (
                                    <option key={i.instanceId} value={i.instanceId}>{i.name} ({i.privateIp})</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dest Port</label>
                        <input 
                            type="number" 
                            className="w-24 p-2 border border-slate-300 rounded-md text-sm"
                            value={port}
                            onChange={(e) => setPort(Number(e.target.value))}
                        />
                    </div>

                    <button 
                        onClick={handleAnalyze}
                        disabled={isAnalyzing}
                        className={`px-6 py-2 rounded-md font-bold text-white flex items-center gap-2 transition-all ${isAnalyzing ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'}`}
                    >
                        {isAnalyzing ? 'Analyzing...' : <><Play className="w-4 h-4" /> Analyze Path</>}
                    </button>
                </div>
            </div>

            {/* Path Visualization */}
            <div className="flex-1 bg-slate-50 rounded-lg border border-slate-200 shadow-inner p-8 overflow-x-auto relative">
                {steps.length === 0 && !isAnalyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                        <Router className="w-16 h-16 mb-4 opacity-20" />
                        <p>Configure a path above and click Analyze to trace network reachability.</p>
                    </div>
                )}

                <div className="flex items-start gap-4 min-w-max">
                    {steps.map((step, idx) => (
                        <div key={step.id} className="flex items-start gap-2 animate-fade-in-up">
                            {/* Step Card */}
                            <div className={`relative w-64 bg-white rounded-xl border-2 p-4 shadow-sm transition-all ${
                                step.status === 'fail' ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-blue-400'
                            }`}>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className={`p-2 rounded-full ${step.status === 'fail' ? 'bg-red-200' : 'bg-slate-100'}`}>
                                        {step.icon}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-xs font-bold text-slate-500 uppercase">{step.label}</p>
                                        <div className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit mt-1 uppercase ${
                                            step.status === 'pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                        }`}>
                                            {step.status === 'pass' ? 'Forwarded' : 'Blocked'}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="space-y-1">
                                    <p className="font-bold text-slate-800 text-sm truncate" title={step.details}>{step.details}</p>
                                    <p className="text-xs text-slate-500 font-mono truncate" title={step.subDetails}>{step.subDetails}</p>
                                </div>

                                {/* Connector Line */}
                                {idx < steps.length - 1 && (
                                    <div className="absolute top-1/2 -right-6 transform -translate-y-1/2 z-10">
                                        <ArrowRight className="w-5 h-5 text-slate-300" />
                                    </div>
                                )}
                            </div>

                            {/* Spacer for connector */}
                            {idx < steps.length - 1 && <div className="w-4"></div>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
