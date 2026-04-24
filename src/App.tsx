/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Submit from './pages/Submit';
import Admin from './pages/Admin';
import SpeakUp from './pages/SpeakUp';
import Logistics from './pages/Logistics';
import Directory from './pages/Directory';
import Members from './pages/Members';
import CalendarPage from './pages/CalendarPage';
import Onboarding from './components/Onboarding';
import CostumeRequestForm from './pages/CostumeRequestForm';

export default function App() {
  return (
    <Router>
      <Onboarding />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="/speak-up" element={<SpeakUp />} />
          <Route path="/logistics" element={<Logistics />} />
          <Route path="/directory" element={<Directory />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/members" element={<Members />} />
          <Route path="/costume-request" element={<CostumeRequestForm />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Layout>
    </Router>
  );
}



