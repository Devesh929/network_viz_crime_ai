import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import StateDashboard from './pages/StateDashboard';
import InspectorWorkspace from './pages/InspectorWorkspace';
import Copilot from './pages/Copilot';

function App() {
  return (
    <BrowserRouter basename="/app">
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<StateDashboard />} />
          <Route path="workspace" element={<InspectorWorkspace />} />
          <Route path="copilot" element={<Copilot />} />
          <Route path="index.html" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
