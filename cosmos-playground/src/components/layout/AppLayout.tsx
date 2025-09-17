/**
 * AppLayout Component
 *
 * Enhanced main layout component that provides the overall structure for the Cosmos Playground
 * including header with navigation, project information, user controls, and main content area.
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  FolderOpen,
  Settings,
  Save,
  Download,
  Upload,
  User,
  Zap,
  ChevronDown,
  Bell,
  HelpCircle,
} from 'lucide-react';

import { Button } from '../ui/Button';
import useEditorStore from '../../stores/editorStore';
import { cn } from '../../lib/utils';

interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children, className }) => {
  const location = useLocation();
  const { currentProject, currentUser, isDirty, actions } = useEditorStore();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const navigation = [
    {
      name: 'Playground',
      href: '/',
      icon: Home,
      current: location.pathname === '/' || location.pathname.startsWith('/playground'),
    },
    {
      name: 'Projects',
      href: '/projects',
      icon: FolderOpen,
      current: location.pathname === '/projects',
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: Settings,
      current: location.pathname === '/settings',
    },
  ];

  const handleSave = async () => {
    try {
      await actions.saveProject();
    } catch (error) {
      console.error('Failed to save project:', error);
    }
  };

  const handleExport = () => {
    try {
      const exportData = actions.exportSchema('json');
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentProject?.name || 'cosmos-schema'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export schema:', error);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            actions.importSchema(content, 'json');
          } catch (error) {
            console.error('Failed to import schema:', error);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  return (
    <div className={cn('min-h-screen bg-gray-50', className)}>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 relative z-50">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Brand */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Link to="/" className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <Zap className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">Cosmos Playground</h1>
                  </div>
                </Link>
              </div>

              {/* Desktop Navigation */}
              <nav className="hidden md:ml-8 md:flex md:space-x-8">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={cn(
                        'inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors',
                        item.current
                          ? 'border-blue-500 text-gray-900'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
                      )}
                    >
                      <Icon className="h-4 w-4 mr-2" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Center - Project Info */}
            {currentProject && (
              <div className="hidden lg:flex lg:items-center lg:space-x-4">
                <div className="text-center">
                  <div className="flex items-center space-x-2">
                    <h2 className="text-sm font-semibold text-gray-900">{currentProject.name}</h2>
                    {isDirty && (
                      <div className="w-2 h-2 bg-orange-400 rounded-full" title="Unsaved changes" />
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    {currentProject.description || 'No description'}
                  </p>
                </div>
                <div className="text-xs text-gray-400">
                  v{currentProject.version} • {currentProject.status}
                </div>
              </div>
            )}

            {/* Right side - Actions and User */}
            <div className="flex items-center space-x-4">
              {/* Project Actions */}
              {currentProject && (
                <div className="hidden sm:flex sm:items-center sm:space-x-2">
                  <Button
                    onClick={handleSave}
                    size="sm"
                    variant="outline"
                    disabled={!isDirty}
                    className="text-xs"
                  >
                    <Save className="h-3 w-3 mr-1" />
                    Save
                  </Button>

                  <Button onClick={handleExport} size="sm" variant="outline" className="text-xs">
                    <Download className="h-3 w-3 mr-1" />
                    Export
                  </Button>

                  <Button onClick={handleImport} size="sm" variant="outline" className="text-xs">
                    <Upload className="h-3 w-3 mr-1" />
                    Import
                  </Button>
                </div>
              )}

              {/* Notifications */}
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </Button>

              {/* Help */}
              <Button variant="ghost" size="sm">
                <HelpCircle className="h-4 w-4" />
              </Button>

              {/* User Menu */}
              <div className="relative">
                <Button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  variant="ghost"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">
                    {currentUser?.name || 'Demo User'}
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </Button>

                {/* User Dropdown */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                    <div className="py-1">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900">
                          {currentUser?.name || 'Demo User'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {currentUser?.role || 'admin'} • demo mode
                        </p>
                      </div>

                      <Link
                        to="/settings"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        Settings
                      </Link>

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          // In a real app, this would handle logout
                          console.log('Logout clicked');
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <div className="flex md:hidden">
                <Button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  variant="ghost"
                  size="sm"
                >
                  {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={cn(
                      'flex items-center px-3 py-2 rounded-md text-base font-medium transition-colors',
                      item.current
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50',
                    )}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="h-5 w-5 mr-3" />
                    {item.name}
                  </Link>
                );
              })}
            </div>

            {/* Mobile Project Actions */}
            {currentProject && (
              <div className="px-2 py-3 border-t border-gray-200">
                <div className="grid grid-cols-3 gap-2">
                  <Button onClick={handleSave} size="sm" disabled={!isDirty} className="text-xs">
                    <Save className="h-3 w-3 mr-1" />
                    Save
                  </Button>
                  <Button onClick={handleExport} size="sm" variant="outline" className="text-xs">
                    <Download className="h-3 w-3 mr-1" />
                    Export
                  </Button>
                  <Button onClick={handleImport} size="sm" variant="outline" className="text-xs">
                    <Upload className="h-3 w-3 mr-1" />
                    Import
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Click outside to close dropdowns */}
      {(isMobileMenuOpen || isUserMenuOpen) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setIsMobileMenuOpen(false);
            setIsUserMenuOpen(false);
          }}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 h-[calc(100vh-4rem)]">{children}</main>
    </div>
  );
};

export default AppLayout;
