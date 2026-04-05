import clsx from "clsx";

export function cn(...values: Array<string | false | null | undefined>) {
  return clsx(values);
}

export function formatRelativeTime(dateString: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export function categoryLabel(category: string) {
  return category.replace(/_/g, " ");
}

