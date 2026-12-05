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

  // Sync hash routing for navigation & refresh preservation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash.startsWith('/tool/')) {
        const slug = hash.replace('/tool/', '');
        setCurrentToolSlug(slug);
        setCurrentView('tool-detail');
      } else if (hash.startsWith('/category/')) {
        const cat = hash.replace('/category/', '');
        setSelectedCategory(cat);
        setCurrentView('tools');
      } else if (hash === '/tools') {
        setSelectedCategory('all');
        setCurrentView('tools');
      } else if (hash === '/categories') {
        setCurrentView('categories');
      } else if (hash === '/workflows') {
        setCurrentView('workflows');
      } else if (hash === '/ai') {
        setCurrentView('ai');
      } else if (hash === '/dashboard') {
        setDashboardTab('history');
        setCurrentView('dashboard');
      } else if (hash === '/favorites') {
        setDashboardTab('favorites');
        setCurrentView('dashboard');
      } else if (hash === '/history') {
        setDashboardTab('history');
        setCurrentView('dashboard');
      } else if (hash.startsWith('/support')) {
        if (hash.includes('report')) {
          setSupportTopic('report');
        } else if (hash.includes('feature')) {
          setSupportTopic('feature');
        } else {
          setSupportTopic('general');
        }
        setCurrentView('support');
      } else if (hash === '/pricing') {
        setCurrentView('pricing');
      } else if (hash === '/features') {
        setCurrentView('features');
      } else if (hash === '/about') {
        setCurrentView('about');
      } else if (hash === '/admin') {
        setCurrentView('admin');
      } else if (hash === '/login' || hash === '/signin') {
        setCurrentView('login');
      } else if (hash === '/signup' || hash === '/register') {
        setCurrentView('signup');
      } else {
        setCurrentView('home');
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (view: string, param?: string) => {
    if (view === 'tool-detail' && param) {
      window.location.hash = `/tool/${param}`;
    } else if (view === 'categories' && param) {
      window.location.hash = `/category/${param}`;
    } else if (view === 'support' && param) {
      window.location.hash = `/support/${param}`;
    } else if (view === 'home') {
      window.location.hash = '';
    } else {
      window.location.hash = `/${view}`;
    }
  };

  const handleOpenTool = (slug: string) => {
    navigateTo('tool-detail', slug);
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <FavoritesProvider>
          <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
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
