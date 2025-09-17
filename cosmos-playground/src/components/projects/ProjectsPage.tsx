/**
 * ProjectsPage Component
 *
 * Page for managing Cosmos projects - create, load, delete, and organize projects.
 */

import React from 'react';

const ProjectsPage: React.FC = () => {
  return (
    <div className="h-full bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Projects
          </h1>
          <p className="text-gray-600">
            Manage your Cosmos schema projects
          </p>
        </div>

        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <p className="text-gray-600 mb-2">Project Management</p>
          <p className="text-sm text-gray-500">
            Project listing, creation, and management features will be implemented here.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProjectsPage;
