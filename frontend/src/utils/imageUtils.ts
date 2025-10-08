export const getImageUrl = (path: string | null | undefined): string => {
  if (!path) return '';
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  return `${baseUrl}${path}`;
};
