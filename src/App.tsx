/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { MasterDataWorkspace } from './components/master-data/MasterDataWorkspace';
import { PlanningWorkspace } from './components/planning/PlanningWorkspace';
import { GanttWorkspace } from './components/gantt/GanttWorkspace';
import { OperationsWorkspace } from './components/operations/OperationsWorkspace';
import { PerformanceDashboardsEmpty } from './components/analytics/PerformanceDashboardsEmpty';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100"
        >
          <div className="max-w-md w-full rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-3 text-center">
            <h1 className="text-base font-bold text-red-400">
              خطای غیرمنتظره در رندر رابط کاربری
            </h1>
            <p className="text-xs text-slate-300 font-tech">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer"
            >
              بارگذاری مجدد برنامه
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const WorkspaceRouter: React.FC = () => {
  const { activeWorkspace } = useApp();

  return (
    <AppShell>
      {activeWorkspace === 'master-data' && <MasterDataWorkspace />}
      {activeWorkspace === 'planning' && <PlanningWorkspace />}
      {activeWorkspace === 'gantt' && <GanttWorkspace />}
      {activeWorkspace === 'operations' && <OperationsWorkspace />}
      {activeWorkspace === 'dashboards' && <PerformanceDashboardsEmpty />}
    </AppShell>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </AppErrorBoundary>
  );
}
