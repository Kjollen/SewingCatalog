import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scissors, FolderOpen, FileText, Plus } from 'lucide-react';
import pb from '../lib/pocketbase';
import type { Fabric } from '../types/fabric';
import type { Project } from '../types/project';
import type { Pattern } from '../types/pattern';

export default function HomePage() {
  const [stats, setStats] = useState({ fabrics: 0, projects: 0, patterns: 0 });
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentFabrics, setRecentFabrics] = useState<Fabric[]>([]);

  useEffect(() => {
    loadStats();
    loadRecent();
  }, []);

  const loadStats = async () => {
    try {
      const [fabrics, projects, patterns] = await Promise.all([
        pb.collection('fabrics').getList(1, 1),
        pb.collection('projects').getList(1, 1),
        pb.collection('patterns').getList(1, 1),
      ]);
      setStats({
        fabrics: fabrics.totalItems,
        projects: projects.totalItems,
        patterns: patterns.totalItems,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const loadRecent = async () => {
    try {
      const [projects, fabrics] = await Promise.all([
        pb.collection('projects').getList<Project>(1, 4, {
          sort: '-created',
          expand: 'pattern',
        }),
        pb.collection('fabrics').getList<Fabric>(1, 4, { sort: '-created' }),
      ]);
      setRecentProjects(projects.items);
      setRecentFabrics(fabrics.items);
    } catch (err) {
      console.error('Error loading recent:', err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">SewingCatalog</h1>
          <p className="text-gray-500 mt-1">Каталог тканей, проектов и выкроек</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/fabrics/create"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            <Plus size={16} />
            Ткань
          </Link>
          <Link
            to="/projects/create"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            <Plus size={16} />
            Проект
          </Link>
          <Link
            to="/patterns/create"
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            <Plus size={16} />
            Выкройку
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/fabrics"
          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-100 rounded-lg">
              <Scissors className="text-indigo-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.fabrics}</p>
              <p className="text-sm text-gray-500">Тканей</p>
            </div>
          </div>
        </Link>

        <Link
          to="/projects"
          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <FolderOpen className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.projects}</p>
              <p className="text-sm text-gray-500">Проектов</p>
            </div>
          </div>
        </Link>

        <Link
          to="/patterns"
          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <FileText className="text-purple-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.patterns}</p>
              <p className="text-sm text-gray-500">Выкроек</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Recent Projects */}
      {recentProjects.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Последние проекты</h2>
            <Link to="/projects" className="text-sm text-indigo-600 hover:text-indigo-700">
              Все проекты →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentProjects.map(project => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
              >
                <h3 className="font-medium text-gray-900 truncate">{project.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{project.status}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Fabrics */}
      {recentFabrics.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Последние ткани</h2>
            <Link to="/fabrics" className="text-sm text-indigo-600 hover:text-indigo-700">
              Все ткани →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentFabrics.map(fabric => (
              <Link
                key={fabric.id}
                to={`/fabrics/${fabric.id}`}
                className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
              >
                <h3 className="font-medium text-gray-900 truncate">{fabric.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{fabric.composition}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
