import React, { useState, useEffect } from 'react';
import { NetworkTree } from './components/NetworkTree';
import { CidrPlanner } from './components/CidrPlanner';
import { PythonScriptViewer } from './components/PythonScriptViewer';
import { Ec2Inventory } from './components/Ec2Inventory';
import { CidrList } from './components/CidrList';
import { Dashboard } from './components/Dashboard';
import { TopologyMap } from './components/TopologyMap';
import { SecurityAnalyzer } from './components/SecurityAnalyzer';
import { FirewallInspector } from './components/FirewallInspector';
import { EksInspector } from './components/EksInspector';
import { CloudWatchViewer } from './components/CloudWatchViewer';
import { CloudFrontViewer } from './components/CloudFrontViewer';
import { RouteAnalyzer } from './components/RouteAnalyzer';
import { ReachabilityPath } from './components/ReachabilityPath';
import { CostEstimator } from './components/CostEstimator';
import { ConnectivityMatrix } from './components/ConnectivityMatrix';
import { ComplianceCenter } from './components/ComplianceCenter';
import { CommandPalette } from './components/CommandPalette';
import { Settings } from './components/Settings';
import { IamVisualizer } from './components/IamVisualizer';
import { StorageLens } from './components/StorageLens';
import { MOCK_DATA, MOCK_EC2_INSTANCES, MOCK_TGW, MOCK_PEERING, MOCK_SECURITY_GROUPS, MOCK_NACLS, MOCK_EKS_CLUSTERS, MOCK_CLOUDWATCH_ALARMS, MOCK_CLOUDFRONT_DISTRIBUTIONS, MOCK_ROUTE_TABLES, MOCK_IAM_ROLES, MOCK_S3_BUCKETS } from './services/mockData';
import { ViewMode } from './types';
import { Globe, Calculator, Code2, Server, Share2, FileSpreadsheet, LayoutDashboard, Network, ShieldAlert, BrickWall, Boxes, Activity, Wifi, Router, ArrowRightLeft, DollarSign, CheckCircle, Settings as SettingsIcon, Key, Database, ChevronDown, ChevronRight, BarChart3, Lock } from 'lucide-react';
import { LanguageProvider, useLanguage } from './utils/i18n';

// --- Helper Components ---

const Header = ({ title, subtitle }: { title: string, subtitle: string }) => (
    <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        <p className="text-slate-500 mt-1">{subtitle}</p>
    </div>
)

const SidebarGroup = ({ title, children, isOpen, onToggle }: { title: string, children?: React.ReactNode, isOpen: boolean, onToggle: () => void }) => (
    <div className="mb-1">
        <button 
            onClick={onToggle}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-300 transition-colors"
        >
            {title}
            {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>
        {isOpen && (
            <div className="mt-1 space-y-0.5 animate-fade-in-down origin-top">
                {children}
            </div>
        )}
    </div>
);

const NavButton = ({ active, onClick, icon, label, badge, alertCount }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, badge?: number, alertCount?: number }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-all group ${
            active 
            ? 'bg-blue-600 text-white shadow-md' 
            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
    >
        <div className={`${active ? 'text-white' : 'text-slate-500 group-hover:text-white'}`}>
            {icon}
        </div>
        <div className="flex-1 flex justify-between items-center">
            <span className={`text-sm font-medium ${active ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>{label}</span>
            {alertCount && (
                <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-sm animate-pulse">
                    {alertCount}
                </span>
            )}
            {!alertCount && badge !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${active ? 'bg-blue-500 text-blue-100' : 'bg-slate-800 text-slate-500'}`}>
                    {badge}
                </span>
            )}
        </div>
    </button>
);

const SearchIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
)

// --- Main App Content ---

const AppContent = () => {
  const [view, setView] = useState<ViewMode>('dashboard');
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const { t } = useLanguage();

  // Sidebar Group State
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
      'dashboard': true,
      'viz': true,
      'net': true,
      'compute': false,
      'sec': false,
      'storage': false,
      'tools': false
  });

  const toggleGroup = (key: string) => {
      setOpenGroups(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Command Palette Keyboard Shortcut (Cmd+K / Ctrl+K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCmdOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const handlePlannerAnalysis = (ids: string[]) => {
      setHighlightedIds(ids);
  };

  const handleNavigation = (targetView: string, resourceId?: string) => {
      setView(targetView as ViewMode);
      if (resourceId) {
          setHighlightedIds([resourceId]);
      }
  };

  // Calculate generic alerts/counts for badges
  const securityIssues = MOCK_SECURITY_GROUPS.reduce((acc, sg) => {
      const hasRisk = sg.inboundRules.some(r => r.cidrIp === '0.0.0.0/0' && r.protocol === 'all');
      return acc + (hasRisk ? 1 : 0);
  }, 0);

  return (
    <div className="flex h-screen bg-slate-100 text-slate-800 font-sans overflow-hidden">
      
      <CommandPalette 
        isOpen={isCmdOpen} 
        onClose={() => setIsCmdOpen(false)} 
        data={MOCK_DATA}
        instances={MOCK_EC2_INSTANCES}
        onNavigate={handleNavigation}
      />

      {/* Left Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col border-r border-slate-800 shadow-xl z-20">
        {/* Sidebar Header */}
        <div className="h-16 flex items-center gap-3 px-5 bg-slate-950 border-b border-slate-800 shrink-0">
             <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-1.5 rounded-lg shadow-lg">
                <Share2 className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-base text-white tracking-tight">{t('appTitle')}</span>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
            
            <button 
                onClick={() => setIsCmdOpen(true)}
                className="w-full mb-4 flex items-center justify-between px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-400 transition-colors group"
            >
                <div className="flex items-center gap-2 group-hover:text-slate-200">
                    <SearchIcon className="w-3 h-3" />
                    <span>{t('cmdSearch')}</span>
                </div>
            </button>

            {/* Group: Dashboard */}
            <SidebarGroup title={t('nav_dashboard')} isOpen={openGroups['dashboard']} onToggle={() => toggleGroup('dashboard')}>
                <NavButton active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<LayoutDashboard className="w-4 h-4"/>} label={t('menuDashboard')} />
                <NavButton active={view === 'cost'} onClick={() => setView('cost')} icon={<DollarSign className="w-4 h-4"/>} label={t('menuCost')} />
                <NavButton active={view === 'compliance'} onClick={() => setView('compliance')} icon={<CheckCircle className="w-4 h-4"/>} label={t('menuCompliance')} />
            </SidebarGroup>

            {/* Group: Visualization */}
            <SidebarGroup title={t('nav_visualization')} isOpen={openGroups['viz']} onToggle={() => toggleGroup('viz')}>
                <NavButton active={view === 'topology'} onClick={() => setView('topology')} icon={<Network className="w-4 h-4"/>} label={t('menuTopology')} />
                <NavButton active={view === 'matrix'} onClick={() => setView('matrix')} icon={<Share2 className="w-4 h-4"/>} label={t('menuMatrix')} />
                <NavButton active={view === 'atlas'} onClick={() => setView('atlas')} icon={<Globe className="w-4 h-4"/>} label={t('menuTree')} />
            </SidebarGroup>

            {/* Group: Network */}
            <SidebarGroup title={t('nav_networking')} isOpen={openGroups['net']} onToggle={() => toggleGroup('net')}>
                <NavButton active={view === 'routing'} onClick={() => setView('routing')} icon={<Router className="w-4 h-4"/>} label={t('menuRouting')} />
                <NavButton active={view === 'reachability'} onClick={() => setView('reachability')} icon={<ArrowRightLeft className="w-4 h-4"/>} label={t('menuReachability')} />
                <NavButton active={view === 'cidr'} onClick={() => setView('cidr')} icon={<FileSpreadsheet className="w-4 h-4"/>} label={t('menuCidrList')} />
                <NavButton active={view === 'firewall'} onClick={() => setView('firewall')} icon={<BrickWall className="w-4 h-4"/>} label={t('menuFirewall')} />
            </SidebarGroup>

            {/* Group: Compute */}
            <SidebarGroup title={t('nav_compute')} isOpen={openGroups['compute']} onToggle={() => toggleGroup('compute')}>
                <NavButton active={view === 'inventory'} onClick={() => setView('inventory')} icon={<Server className="w-4 h-4"/>} label={t('menuInventory')} badge={MOCK_EC2_INSTANCES.length} />
                <NavButton active={view === 'eks'} onClick={() => setView('eks')} icon={<Boxes className="w-4 h-4"/>} label={t('menuEks')} />
                <NavButton active={view === 'cloudwatch'} onClick={() => setView('cloudwatch')} icon={<Activity className="w-4 h-4"/>} label={t('menuCloudWatch')} />
            </SidebarGroup>

            {/* Group: Security */}
            <SidebarGroup title={t('nav_security')} isOpen={openGroups['sec']} onToggle={() => toggleGroup('sec')}>
                <NavButton active={view === 'security'} onClick={() => setView('security')} icon={<ShieldAlert className="w-4 h-4"/>} label={t('menuSecurity')} alertCount={securityIssues > 0 ? securityIssues : undefined} />
                <NavButton active={view === 'iam'} onClick={() => setView('iam')} icon={<Key className="w-4 h-4"/>} label={t('menuIam')} />
            </SidebarGroup>

            {/* Group: Storage */}
            <SidebarGroup title={t('nav_storage')} isOpen={openGroups['storage']} onToggle={() => toggleGroup('storage')}>
                <NavButton active={view === 's3'} onClick={() => setView('s3')} icon={<Database className="w-4 h-4"/>} label={t('menuS3')} />
                <NavButton active={view === 'cloudfront'} onClick={() => setView('cloudfront')} icon={<Wifi className="w-4 h-4"/>} label={t('menuCdn')} />
            </SidebarGroup>

            {/* Group: Tools */}
            <SidebarGroup title={t('nav_tools')} isOpen={openGroups['tools']} onToggle={() => toggleGroup('tools')}>
                <NavButton active={view === 'planner'} onClick={() => setView('planner')} icon={<Calculator className="w-4 h-4"/>} label={t('menuPlanner')} />
                <NavButton active={view === 'script'} onClick={() => setView('script')} icon={<Code2 className="w-4 h-4"/>} label={t('menuIntegration')} />
                <NavButton active={view === 'settings'} onClick={() => setView('settings')} icon={<SettingsIcon className="w-4 h-4"/>} label={t('menuSettings')} />
            </SidebarGroup>

        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 text-[10px] text-slate-500 bg-slate-950/30">
            {t('footer')}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-slate-100 p-8 relative">
        <div className="max-w-7xl mx-auto space-y-6">
            
            {view === 'dashboard' && (
                 <div className="animate-fade-in">
                    <Header title={t('dashTitle')} subtitle={t('dashSubtitle')} />
                    <Dashboard data={MOCK_DATA} ec2Data={MOCK_EC2_INSTANCES} />
                 </div>
            )}

            {view === 'topology' && (
                <div className="animate-fade-in">
                    <Header title={t('menuTopology')} subtitle={t('descHubSpoke')} />
                    <TopologyMap data={MOCK_DATA} tgws={MOCK_TGW} peerings={MOCK_PEERING} />
                </div>
            )}

             {view === 'matrix' && (
                <div className="animate-fade-in">
                    <Header title={t('menuMatrix')} subtitle={t('descGrid')} />
                    <ConnectivityMatrix data={MOCK_DATA} tgws={MOCK_TGW} peerings={MOCK_PEERING} />
                </div>
            )}

            {view === 'atlas' && (
                <div className="animate-fade-in">
                    <Header title={t('menuTree')} subtitle={t('descTree')} />
                    <NetworkTree data={MOCK_DATA} highlightIds={highlightedIds} />
                </div>
            )}

            {view === 'routing' && (
                <div className="animate-fade-in">
                    <Header title={t('menuRouting')} subtitle={t('descTraffic')} />
                    <RouteAnalyzer routeTables={MOCK_ROUTE_TABLES} accounts={MOCK_DATA} />
                </div>
            )}

            {view === 'reachability' && (
                <div className="animate-fade-in">
                    <Header title={t('menuReachability')} subtitle={t('descSim')} />
                    <ReachabilityPath 
                        instances={MOCK_EC2_INSTANCES} 
                        sgs={MOCK_SECURITY_GROUPS} 
                        nacls={MOCK_NACLS} 
                        routeTables={MOCK_ROUTE_TABLES} 
                        accounts={MOCK_DATA} 
                    />
                </div>
            )}

            {view === 'cost' && (
                <div className="animate-fade-in">
                    <Header title={t('menuCost')} subtitle={t('descBill')} />
                    <CostEstimator ec2Data={MOCK_EC2_INSTANCES} accounts={MOCK_DATA} tgws={MOCK_TGW} />
                </div>
            )}

            {view === 'compliance' && (
                <div className="animate-fade-in">
                    <Header title={t('compTitle')} subtitle={t('compSubtitle')} />
                    <ComplianceCenter data={MOCK_DATA} securityGroups={MOCK_SECURITY_GROUPS} instances={MOCK_EC2_INSTANCES} />
                </div>
            )}
            
            {view === 'cidr' && (
                <div className="animate-fade-in">
                     <Header title={t('menuCidrList')} subtitle={t('descIpList')} />
                    <CidrList data={MOCK_DATA} />
                </div>
            )}
            
            {view === 'planner' && (
                <div className="animate-fade-in">
                    <Header title={t('menuPlanner')} subtitle="Plan new network segments safely by checking against existing allocations." />
                    <CidrPlanner 
                        data={MOCK_DATA} 
                        onAnalysisComplete={handlePlannerAnalysis} 
                        onRequestViewTopology={() => setView('atlas')}
                    />
                </div>
            )}

            {view === 'inventory' && (
                <div className="animate-fade-in">
                    <Header title={t('menuInventory')} subtitle="A unified view of computing resources across all regions." />
                    <Ec2Inventory data={MOCK_EC2_INSTANCES} />
                </div>
            )}
            
            {view === 'security' && (
                <div className="animate-fade-in">
                    <Header title={t('menuSecurity')} subtitle={t('descRisk')} />
                    <SecurityAnalyzer securityGroups={MOCK_SECURITY_GROUPS} />
                </div>
            )}

            {view === 'iam' && (
                <div className="animate-fade-in">
                    <Header title={t('menuIam')} subtitle={t('descIam')} />
                    <IamVisualizer roles={MOCK_IAM_ROLES} />
                </div>
            )}

             {view === 'firewall' && (
                <div className="animate-fade-in">
                    <Header title={t('menuFirewall')} subtitle={t('descNacl')} />
                    <FirewallInspector nacls={MOCK_NACLS} accounts={MOCK_DATA} />
                </div>
            )}

            {view === 'eks' && (
                <div className="animate-fade-in">
                    <Header title={t('menuEks')} subtitle="View Kubernetes clusters, node groups, and network integration." />
                    <EksInspector clusters={MOCK_EKS_CLUSTERS} />
                </div>
            )}

             {view === 's3' && (
                <div className="animate-fade-in">
                    <Header title={t('menuS3')} subtitle={t('descS3')} />
                    <StorageLens buckets={MOCK_S3_BUCKETS} />
                </div>
            )}

            {view === 'cloudwatch' && (
                <div className="animate-fade-in">
                    <Header title={t('menuCloudWatch')} subtitle={t('descAlarms')} />
                    <CloudWatchViewer alarms={MOCK_CLOUDWATCH_ALARMS} />
                </div>
            )}

            {view === 'cloudfront' && (
                <div className="animate-fade-in">
                    <Header title={t('menuCdn')} subtitle="Visualize content delivery distributions and edge configurations." />
                    <CloudFrontViewer distributions={MOCK_CLOUDFRONT_DISTRIBUTIONS} />
                </div>
            )}

            {view === 'script' && (
                <div className="animate-fade-in">
                    <Header title={t('menuIntegration')} subtitle="Resources for fetching and validating your AWS network data." />
                    <PythonScriptViewer />
                </div>
            )}

            {view === 'settings' && (
                <div className="animate-fade-in">
                    <Header title={t('menuSettings')} subtitle={t('settingsSubtitle')} />
                    <Settings />
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

const App = () => (
    <LanguageProvider>
        <AppContent />
    </LanguageProvider>
);

export default App;