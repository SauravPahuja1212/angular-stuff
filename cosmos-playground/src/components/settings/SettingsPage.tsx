/**
 * SettingsPage Component
 *
 * Page for configuring Cosmos playground settings, preferences, and user options.
 */

import React from 'react';

const SettingsPage: React.FC = () => {
  return (
    <div className="h-full bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Settings
          </h1>
          <p className="text-gray-600">
            Configure your Cosmos playground preferences
          </p>
        </div>

        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <p className="text-gray-600 mb-2">Settings & Preferences</p>
          <p className="text-sm text-gray-500">
            User preferences, theme settings, and configuration options will be implemented here.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
