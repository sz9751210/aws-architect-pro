
import React, { createContext, useState, useContext, ReactNode } from 'react';

export type Language = 'en' | 'zh-TW';

export const translations = {
    en: {
        appTitle: "AWS Architect Pro",
        footer: "AWS Architect Pro v5.3 • Enterprise Edition",
        
        // Navigation Categories (New)
        nav_dashboard: "Executive View",
        nav_visualization: "Visualization",
        nav_networking: "Network & Traffic",
        nav_compute: "Compute & Containers",
        nav_security: "Security & IAM",
        nav_storage: "Storage & CDN",
        nav_tools: "Tools & Settings",

        // Navigation Items
        menuDashboard: "Dashboard",
        menuTopology: "Topology Map",
        menuMatrix: "Connectivity Matrix",
        menuCost: "Cost Estimator",
        menuTree: "Network Hierarchy",
        menuRouting: "Route Tables",
        menuCidrList: "CIDR Allocations",
        menuInventory: "EC2 Inventory",
        menuEks: "EKS Clusters",
        menuCdn: "CloudFront CDN",
        menuCompliance: "Compliance Center",
        menuReachability: "Reachability Path",
        menuSecurity: "Security Auditor",
        menuFirewall: "Firewall Inspector",
        menuCloudWatch: "CloudWatch",
        menuPlanner: "CIDR Planner",
        menuIntegration: "Integration",
        menuSettings: "System Settings",
        menuIam: "IAM Analysis",
        menuS3: "Storage Lens",

        // Actions
        actionConnect: "Connect",
        actionStop: "Stop",
        actionStart: "Start",
        actionReboot: "Reboot",
        lblRunning: "Running",
        lblStopped: "Stopped",
        
        // IAM
        iamSearchPlaceholder: "Search Roles...",
        iamTrustRel: "Trust Relationships",
        iamPermissions: "Permissions",

        // S3
        s3EstCost: "Est. Cost/Mo",
        s3Encryption: "Encryption",

        // Common
        search: "Search...",
        refresh: "Refresh",
        loading: "Loading...",
        cmdSearch: "Quick Search (Cmd+K)"
    },
    'zh-TW': {
        appTitle: "AWS 架構大師 Pro",
        footer: "AWS 架構大師 Pro v5.3 • 企業旗艦版",

        // Navigation Categories (New)
        nav_dashboard: "高階決策視圖",
        nav_visualization: "架構視覺化",
        nav_networking: "網路與流量",
        nav_compute: "運算與容器",
        nav_security: "資安與權限",
        nav_storage: "儲存與派發",
        nav_tools: "工具與設定",

        // Navigation Items
        menuDashboard: "儀表板",
        menuTopology: "網路拓樸圖",
        menuMatrix: "連通性矩陣",
        menuCost: "成本估算",
        menuTree: "網路層級樹",
        menuRouting: "路由分析",
        menuCidrList: "CIDR 分配表",
        menuInventory: "EC2 資源清單",
        menuEks: "EKS 叢集檢測",
        menuCdn: "CloudFront CDN",
        menuCompliance: "合規與優化中心",
        menuReachability: "連通性路徑分析",
        menuSecurity: "安全組審計",
        menuFirewall: "防火牆 (NACL) 檢測",
        menuCloudWatch: "CloudWatch 監控",
        menuPlanner: "CIDR 規劃工具",
        menuIntegration: "整合腳本",
        menuSettings: "系統設定",
        menuIam: "IAM 權限分析",
        menuS3: "S3 儲存透視鏡",

        // Actions
        actionConnect: "連線 (SSM)",
        actionStop: "停止",
        actionStart: "啟動",
        actionReboot: "重啟",
        lblRunning: "運行中",
        lblStopped: "已停止",

        // IAM
        iamSearchPlaceholder: "搜尋角色名稱...",
        iamTrustRel: "信任關係 (Trust Policy)",
        iamPermissions: "權限策略 (Permissions)",

        // S3
        s3EstCost: "預估月費",
        s3Encryption: "加密狀態",

        // Common
        search: "搜尋...",
        refresh: "重新整理",
        loading: "載入中...",
        cmdSearch: "快速搜尋 (Cmd+K)"
    }
};

type LanguageContextType = {
    lang: Language;
    setLang: (lang: Language) => void;
    t: (key: keyof typeof translations['en']) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [lang, setLang] = useState<Language>('en');

    const t = (key: keyof typeof translations['en']) => {
        return translations[lang][key] || key;
    };

    return (
        <LanguageContext.Provider value={{ lang, setLang, t }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};
