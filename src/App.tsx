import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Home, Scissors, FolderOpen, FileText, LogOut } from 'lucide-react';
import pb, { restoreAuth } from './lib/pocketbase';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import HomePage from './pages/HomePage';
import FabricsPage from './pages/FabricsPage';
import FabricDetailPage from './pages/FabricDetailPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import PatternsPage from './pages/PatternsPage';
import PatternDetailPage from './pages/PatternDetailPage';
import CreateFabricPage from './pages/CreateFabricPage';
import CreateProjectPage from './pages/CreateProjectPage';
import CreatePatternPage from './pages/CreatePatternPage';

function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthed, setIsAuthed] = useState(pb.authStore.isValid);

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange(() => {
      setIsAuthed(pb.authStore.isValid);
    });
    return unsubscribe;
  }, []);

  const isActive = (path: string) => 
    location.pathname === path || location.pathname.startsWith(path + '/');

  const handleLogout = () => {
    pb.authStore.clear();
    navigate('/auth');
  };

  // Если не авторизован — навигацию не показываем
  if (!isAuthed) return null;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-indigo-600">
            <Scissors size={24} />
            <span className="hidden sm:inline">SewingCatalog</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/') && location.pathname === '/'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Home size={18} />
              <span className="hidden sm:inline">Главная</span>
            </Link>
            <Link
              to="/fabrics"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/fabrics') ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Scissors size={18} />
              <span className="hidden sm:inline">Ткани</span>
            </Link>
            <Link
              to="/projects"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/projects') ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <FolderOpen size={18} />
              <span className="hidden sm:inline">Проекты</span>
            </Link>
            <Link
              to="/patterns"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/patterns') ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <FileText size={18} />
              <span className="hidden sm:inline">Выкройки</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 ml-2"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/fabrics" element={<FabricsPage />} />
            <Route path="/fabrics/create" element={<CreateFabricPage />} />
            <Route path="/fabrics/:id" element={<FabricDetailPage />} />
            <Route path="/fabrics/:id/edit" element={<CreateFabricPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/create" element={<CreateProjectPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/projects/:id/edit" element={<CreateProjectPage />} />
            <Route path="/patterns" element={<PatternsPage />} />
            <Route path="/patterns/create" element={<CreatePatternPage />} />
            <Route path="/patterns/:id" element={<PatternDetailPage />} />
            <Route path="/patterns/:id/edit" element={<CreatePatternPage />} />
          </Route>
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    restoreAuth();
  }, []);

  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
