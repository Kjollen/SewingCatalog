interface StatusBadgeProps {
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
}

const statusConfig = {
  planned: { label: 'Запланирован', color: 'bg-blue-100 text-blue-800' },
  in_progress: { label: 'В процессе', color: 'bg-yellow-100 text-yellow-800' },
  completed: { label: 'Завершён', color: 'bg-green-100 text-green-800' },
  on_hold: { label: 'На паузе', color: 'bg-gray-100 text-gray-800' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
}
