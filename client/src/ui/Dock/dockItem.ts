import { topWindowId, type Windows } from '@/core/os/windowsState';

export type DockStatus = 'closed' | 'open' | 'focused';
export type DockAction = 'open' | 'focus' | 'minimize';

const actions: Record<DockStatus, DockAction> = {
  closed: 'open',
  open: 'focus',
  focused: 'minimize',
};

export const dockStatus = (windows: Windows, id: string): DockStatus => {
  if (!windows[id]?.isOpen) {
    return 'closed';
  }
  return topWindowId(windows) === id ? 'focused' : 'open';
};

export const dockAction = (status: DockStatus): DockAction => actions[status];
