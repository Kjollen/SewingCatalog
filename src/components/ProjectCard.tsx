import { Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { getFileURL } from '../lib/pocketbase';
import StatusBadge from './StatusBadge';
import type { Project } from '../types/project';

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const thumbnail = project.photos?.[0];

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
    >
      {/* Photo */}
      <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
        {thumbnail ? (
          <img
            src={getFileURL(project, thumbnail, '400x300')}
            alt={project.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <Camera size={48} />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <StatusBadge status={project.status} />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
          {project.name}
        </h3>
        {project.expand?.pattern && (
          <p className="text-sm text-indigo-500 mt-1 truncate">
            📐 {project.expand.pattern.name}
          </p>
        )}
        {project.machine_settings && (
          <p className="text-xs text-gray-500 mt-1">
            ⚙️ NECCHI 1300: {project.machine_settings}
          </p>
        )}
        <div className="flex flex-wrap gap-1 mt-2">
          {project.tags?.slice(0, 3).map(tag => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
