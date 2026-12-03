const ACTION_COLOR: Record<string, string> = {
  Created: '#7c3aed',
  Edited: '#2563eb',
  Published: '#15803d',
  Closed: '#475569',
  Deleted: '#b91c1c',
};

export function actionVerb(action: string): string {
  switch (action) {
    case 'Created':
      return 'created';
    case 'Edited':
      return 'edited';
    case 'Published':
      return 'published';
    case 'Closed':
      return 'closed';
    case 'Deleted':
      return 'deleted';
    default:
      // e.g. "OpenedToTalentPool" -> "opened to talent pool"
      return action.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  }
}

export function actionColor(action: string): string {
  return ACTION_COLOR[action] ?? '#b45309';
}

export function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(d: string): string {
  return new Date(d).toLocaleTimeString('en-ZA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
