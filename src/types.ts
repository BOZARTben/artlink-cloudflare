export interface ShortLink {
  id: string;
  originalUrl: string;
  shortSlug: string;
  title: string;
  clicks: number;
  isActive: boolean;
  redirectCode: 301 | 302;
  createdAt: string;
  updatedAt: string;
  lastClickedAt: string;
  dailyClicks: Record<string, number>;
  qrColor: string;
  qrBg: string;
}

export interface CreateLinkInput {
  originalUrl: string;
  shortSlug?: string;
  title?: string;
  redirectCode: 301 | 302;
  qrColor?: string;
  qrBg?: string;
}

export interface UpdateLinkPatch {
  originalUrl?: string;
  title?: string;
  isActive?: boolean;
  redirectCode?: 301 | 302;
  qrColor?: string;
  qrBg?: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export type LinkFilter = 'all' | 'active' | 'inactive';
export type LinkSort = 'newest' | 'clicks' | 'lastClicked';

export interface DailyPoint {
  dateKey: string;
  label: string;
  shortLabel: string;
  clicks: number;
}
