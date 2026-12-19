import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import './PanelTabs.css';

export interface PanelTab {
  id: string;
  label: ReactNode;
}

type PanelTabsProps = {
  idPrefix: string;
  label: string;
  tabs: PanelTab[];
  selectedId: string;
  onSelect: (id: string) => void;
  footer?: ReactNode;
  children: ReactNode;
};

const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
const panelId = (prefix: string) => `${prefix}-panel`;

export const PanelTabs = ({
  idPrefix,
  label,
  tabs,
  selectedId,
  onSelect,
  footer,
  children,
}: PanelTabsProps) => {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const moveSelection = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const index = tabs.findIndex(({ id }) => id === selectedId);
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onSelect(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <div className="panel-tabs">
      <div
        className="panel-tabs__list"
        role="tablist"
        aria-label={label}
        aria-orientation="vertical"
        onKeyDown={moveSelection}
      >
        {tabs.map(({ id, label: tabLabel }) => (
          <button
            key={id}
            ref={(element) => {
              tabRefs.current[id] = element;
            }}
            id={tabId(idPrefix, id)}
            type="button"
            role="tab"
            className="panel-tabs__tab"
            aria-selected={id === selectedId}
            aria-controls={panelId(idPrefix)}
            tabIndex={id === selectedId ? 0 : -1}
            onClick={() => onSelect(id)}
          >
            {tabLabel}
          </button>
        ))}
        <div className="panel-tabs__footer">{footer}</div>
      </div>
      <div
        id={panelId(idPrefix)}
        className="panel-tabs__panel"
        role="tabpanel"
        aria-labelledby={tabId(idPrefix, selectedId)}
      >
        {children}
      </div>
    </div>
  );
};
