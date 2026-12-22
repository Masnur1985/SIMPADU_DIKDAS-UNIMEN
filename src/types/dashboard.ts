import { UserRole } from './index';

export type TaskCategory = 'approval' | 'report' | 'input' | 'monev';

export interface PinnedTaskDefinition {
  id: string;
  title: string;
  shortTitle?: string;
  description: string;
  category: TaskCategory;
  roles: UserRole[];
  iconName: string;
  targetTab: string;
  subTabDetail?: string;
  actionType?: 'navigate' | 'export_csv' | 'print_surat_tugas' | 'print_rekap';
  isUrgent?: boolean;
  defaultPinnedRoles?: UserRole[];
}

export interface PinnedTaskWithBadge extends PinnedTaskDefinition {
  badgeText: string;
  badgeCount?: number;
  badgeVariant: 'warning' | 'info' | 'success' | 'danger' | 'neutral';
  isPinned: boolean;
}
