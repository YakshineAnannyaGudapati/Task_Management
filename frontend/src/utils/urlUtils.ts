// Utility functions for URL formatting

/**
 * Converts a name to URL-friendly format (lowercase with hyphens)
 * Example: "My Project Name" -> "my-project-name"
 */
export function nameToUrl(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, ''); // Remove any non-alphanumeric characters except hyphens
}

/**
 * Converts a URL-friendly format back to display name
 * Example: "my-project-name" -> "My Project Name"
 */
export function urlToName(urlName: string): string {
  return decodeURIComponent(urlName)
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Convert a name to a format suitable for API search
 */
export function nameForSearch(name: string): string {
  return decodeURIComponent(name).replace(/-/g, ' ');
}

/**
 * Finds a project by either its original name or URL-friendly name
 */
export function findProjectByName(projects: any[], searchName: string): any | null {
  let project = projects.find(p => p.name === searchName);
  if (project) return project;
  
  // Then try URL-friendly match
  project = projects.find(p => nameToUrl(p.name) === searchName);
  if (project) return project;
  
  // Finally try converting URL back to name
  const displayName = urlToName(searchName);
  return projects.find(p => p.name === displayName) || null;
}

/**
 * Finds a sprint by either its original name or URL-friendly name
 */
export function findSprintByName(sprints: any[], searchName: string, projectId: string): any | null {
  const projectSprints = sprints.filter(s => s.projectId === projectId);
  
  // First try exact match
  let sprint = projectSprints.find(s => s.name === searchName);
  if (sprint) return sprint;
  
  // Then try URL-friendly match
  sprint = projectSprints.find(s => nameToUrl(s.name) === searchName);
  if (sprint) return sprint;
  
  // Finally try converting URL back to name
  const displayName = urlToName(searchName);
  return projectSprints.find(s => s.name === displayName) || null;
}
