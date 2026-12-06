import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { MobileBottomBar } from './components/common/MobileBottomBar';
import { CommandPalette } from './components/common/CommandPalette';
import { HomePage } from './components/home/HomePage';
import { ToolsDirectoryPage } from './components/tools/ToolsDirectoryPage';
import { ToolDetailPage } from './components/tools/ToolDetailPage';
import { CategoriesPage } from './components/categories/CategoriesPage';
import { WorkflowBuilder } from './components/workflows/WorkflowBuilder';
import { VaultAiAssistant } from './components/ai/VaultAiAssistant';
import { UserDashboard } from './components/dashboard/UserDashboard';
import { PricingPage } from './components/pricing/PricingPage';
import { AdminPanel } from './components/admin/AdminPanel';
import { SupportPage } from './components/support/SupportPage';
import { AuthPage } from './components/auth/AuthPage';
import { FeaturesPage } from './components/marketing/FeaturesPage';
import { AboutPage } from './components/marketing/AboutPage';
import { PrivacyPolicyPage } from './components/legal/PrivacyPolicyPage';
import { TermsOfServicePage } from './components/legal/TermsOfServicePage';
import { getToolBySlug } from './data/toolsData';

type ViewMode =
  | 'home'
  | 'tools'
  | 'tool-detail'
  | 'categories'
  | 'workflows'
  | 'ai'
  | 'dashboard'
  | 'pricing'
  | 'features'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'admin'
  | 'support'
  | 'login'
  | 'signup';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewMode>('home');
  const [currentToolSlug, setCurrentToolSlug] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dashboardTab, setDashboardTab] = useState<'history' | 'favorites' | 'account'>('history');
  const [supportTopic, setSupportTopic] = useState<'general' | 'report' | 'feature'>('general');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Sync clean URL routing (History API) with backward compatibility for legacy #/ links
  const syncRouteFromLocation = React.useCallback(() => {
    let path = window.location.pathname || '/';
    const hash = window.location.hash;

    if (hash.startsWith('#/')) {
      path = hash.slice(1);
      window.history.replaceState(null, '', path);
    }

    const cleanPath = path.length > 1 ? path.replace(/\/+$/, '') : path;

    if (cleanPath.startsWith('/tool/')) {
      const slug = cleanPath.replace('/tool/', '');
      setCurrentToolSlug(slug);
      setCurrentView('tool-detail');
    } else if (cleanPath.startsWith('/category/')) {
      const cat = cleanPath.replace('/category/', '');
      setSelectedCategory(cat);
      setCurrentView('tools');
    } else if (cleanPath === '/tools') {
      setSelectedCategory('all');
      setCurrentView('tools');
    } else if (cleanPath === '/categories') {
      setCurrentView('categories');
    } else if (cleanPath === '/workflows') {
      setCurrentView('workflows');
    } else if (cleanPath === '/ai') {
      setCurrentView('ai');
    } else if (cleanPath === '/dashboard') {
      setDashboardTab('history');
      setCurrentView('dashboard');
    } else if (cleanPath === '/favorites') {
      setDashboardTab('favorites');
      setCurrentView('dashboard');
    } else if (cleanPath === '/history') {
      setDashboardTab('history');
      setCurrentView('dashboard');
    } else if (cleanPath.startsWith('/support')) {
      if (cleanPath.includes('report')) {
        setSupportTopic('report');
      } else if (cleanPath.includes('feature')) {
        setSupportTopic('feature');
      } else {
        setSupportTopic('general');
      }
      setCurrentView('support');
    } else if (cleanPath === '/pricing') {
      setCurrentView('pricing');
    } else if (cleanPath === '/features') {
      setCurrentView('features');
    } else if (cleanPath === '/about') {
      setCurrentView('about');
    } else if (cleanPath === '/privacy') {
      setCurrentView('privacy');
    } else if (cleanPath === '/terms') {
      setCurrentView('terms');
    } else if (cleanPath === '/admin') {
      setCurrentView('admin');
    } else if (cleanPath === '/login' || cleanPath === '/signin') {
      setCurrentView('login');
    } else if (cleanPath === '/signup' || cleanPath === '/register') {
      setCurrentView('signup');
    } else {
      setCurrentView('home');
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    syncRouteFromLocation();
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => window.removeEventListener('popstate', syncRouteFromLocation);
  }, [syncRouteFromLocation]);

  // Update per-route title, description, and canonical URL for search engines & AdSense
  useEffect(() => {
    const viewMeta: Record<ViewMode, { title: string; description: string }> = {
      home: {
        title: 'ToolVault – 83+ Browser PDF, Media & Developer Tools',
        description:
          'Process PDFs, resize images, extract audio, decode JWTs, generate invoices, and calculate finances 100% locally in your browser with ToolVault.',
      },
      tools: {
        title:
          selectedCategory && selectedCategory !== 'all'
            ? `${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)} Tools – ToolVault`
            : 'All 83+ Browser Tools Directory – ToolVault',
        description:
          'Browse 83+ fast, zero-upload utilities across PDF editing, creator media, image optimization, coding, invoicing, and student calculators.',
      },
      'tool-detail': {
        title: 'Utility Tool – ToolVault',
        description: 'Run fast, private browser-local utilities on ToolVault with zero server uploads.',
      },
      categories: {
        title: 'Tool Categories – ToolVault',
        description: 'Explore 8 specialized tool suites including PDF, Image, Creator, Developer, Student, and Finance.',
      },
      workflows: {
        title: 'Automated File Workflows – ToolVault',
        description: 'Chain multiple local browser utilities into repeatable multi-step file workflows.',
      },
      ai: {
        title: 'Vault AI Tool Discovery Assistant – ToolVault',
        description: 'Find the right browser utility and build automated workflows with offline intent discovery.',
      },
      dashboard: {
        title: 'Workspace Dashboard – ToolVault',
        description: 'Review your recent tool history, saved favorites, daily pass quota, and account settings.',
      },
      pricing: {
        title: 'Pricing Plans & Student Access – ToolVault',
        description: 'Use all 83+ tools free with 100 passes/day, claim STUDENT100 for 1 free month, or unlock unlimited Pro scale via UPI QR.',
      },
      features: {
        title: 'Features & Browser Architecture – ToolVault',
        description: 'Discover how ToolVault runs 83+ PDF, media, developer, and productivity tools 100% inside your browser.',
      },
      about: {
        title: 'About Us – ToolVault',
        description: 'Learn about ToolVault, our zero-upload privacy architecture, founder story, and contact information.',
      },
      privacy: {
        title: 'Privacy Policy – ToolVault',
        description: 'Read how ToolVault handles client-side file privacy, browser local storage, cookies, and Google AdSense.',
      },
      terms: {
        title: 'Terms of Service – ToolVault',
        description: 'Review ToolVault terms of service, free daily pass quotas, STUDENT100 promo rules, and UPI Pro plans.',
      },
      admin: {
        title: 'Admin Console – ToolVault',
        description: 'Manage local workspace tools, users, and audit logs on ToolVault.',
      },
      support: {
        title: 'Help Center & Support – ToolVault',
        description: 'Find answers to frequently asked questions, report bugs, or request new browser utilities.',
      },
      login: {
        title: 'Sign In – ToolVault',
        description: 'Sign in to your ToolVault workspace.',
      },
      signup: {
        title: 'Create Account – ToolVault',
        description: 'Create a free ToolVault workspace account.',
      },
    };

    let { title, description } = viewMeta[currentView];
    if (currentView === 'tool-detail' && currentToolSlug) {
      const tool = getToolBySlug(currentToolSlug);
      if (tool) {
        title = `${tool.name} – ToolVault`;
        description = tool.description;
      }
    }

    document.title = title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [currentView, currentToolSlug, selectedCategory]);

  const navigateTo = (view: string, param?: string) => {
    let targetPath = '/';
    if (view === 'tool-detail' && param) {
      targetPath = `/tool/${param}`;
    } else if (view === 'categories' && param) {
      targetPath = `/category/${param}`;
    } else if (view === 'support' && param) {
      targetPath = `/support/${param}`;
    } else if (view === 'home') {
      targetPath = '/';
    } else {
      targetPath = `/${view}`;
    }

    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({}, '', targetPath);
    }
    syncRouteFromLocation();
  };

  const handleOpenTool = (slug: string) => {
    navigateTo('tool-detail', slug);
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <FavoritesProvider>
          <div className="min-h-screen overflow-x-clip flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
            {/* Top Navigation */}
            <Navbar
              currentView={currentView}
              onNavigate={navigateTo}
              onOpenSearch={() => setCommandPaletteOpen(true)}
            />

            {/* Main Content Area */}
            <main className="flex-1 pb-20 md:pb-12">
              {currentView === 'home' && (
                <HomePage
                  onOpenTool={handleOpenTool}
                  onNavigate={navigateTo}
                  onOpenSearch={() => setCommandPaletteOpen(true)}
                />
              )}

              {currentView === 'tools' && (
                <ToolsDirectoryPage
                  initialCategory={selectedCategory}
                  onOpenTool={handleOpenTool}
                  onNavigate={navigateTo}
                />
              )}

              {currentView === 'tool-detail' && currentToolSlug && (
                <ToolDetailPage
                  toolSlug={currentToolSlug}
                  onBack={() => navigateTo('tools')}
                  onOpenTool={handleOpenTool}
                  onNavigate={navigateTo}
                />
              )}

              {currentView === 'categories' && (
                <CategoriesPage
                  onSelectCategory={(catSlug) => navigateTo('categories', catSlug)}
                  onOpenTool={handleOpenTool}
                />
              )}

              {currentView === 'workflows' && (
                <WorkflowBuilder onOpenTool={handleOpenTool} />
              )}

              {currentView === 'ai' && (
                <VaultAiAssistant
                  onOpenTool={handleOpenTool}
                  onOpenWorkflows={() => navigateTo('workflows')}
                />
              )}

              {currentView === 'dashboard' && (
                <UserDashboard
                  initialTab={dashboardTab}
                  onOpenTool={handleOpenTool}
                  onNavigate={navigateTo}
                />
              )}

              {currentView === 'pricing' && (
                <PricingPage />
              )}

              {currentView === 'features' && (
                <FeaturesPage
                  onNavigate={navigateTo}
                  onOpenTool={handleOpenTool}
                />
              )}

              {currentView === 'about' && (
                <AboutPage
                  onNavigate={navigateTo}
                  onOpenTool={handleOpenTool}
                />
              )}

              {currentView === 'privacy' && (
                <PrivacyPolicyPage onNavigate={navigateTo} />
              )}

              {currentView === 'terms' && (
                <TermsOfServicePage onNavigate={navigateTo} />
              )}

              {currentView === 'support' && (
                <SupportPage
                  initialTopic={supportTopic}
                  onNavigate={navigateTo}
                  onOpenTool={handleOpenTool}
                />
              )}

              {currentView === 'admin' && (
                <AdminPanel />
              )}

              {(currentView === 'login' || currentView === 'signup') && (
                <AuthPage
                  initialMode={currentView === 'signup' ? 'signup' : 'login'}
                  onSuccess={() => navigateTo('dashboard')}
                  onNavigate={navigateTo}
                />
              )}
            </main>

            {/* Desktop Footer */}
            <Footer onNavigate={navigateTo} />

            {/* Mobile Bottom Quick Navigation */}
            <MobileBottomBar currentView={currentView} onNavigate={navigateTo} />

            {/* Global Command Palette (Ctrl+K) */}
            <CommandPalette
              isOpen={commandPaletteOpen}
              onClose={() => setCommandPaletteOpen(false)}
              onSelectTool={handleOpenTool}
              onSelectCategory={(slug) => navigateTo('categories', slug)}
              onSelectWorkflow={(_id) => navigateTo('workflows')}
              onNavigate={navigateTo}
            />
          </div>
        </FavoritesProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
