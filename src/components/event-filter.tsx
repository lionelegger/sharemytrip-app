import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Chip, ChipRow } from '@/components/ui/form';
import { authStorage } from '@/lib/storage';

/**
 * Whether the Plan, Map and Budget show every event or only those you take
 * part in. One choice for all three, remembered on this device.
 */
export type EventFilter = 'all' | 'mine';

const KEY = 'planFilter';

function saved(): EventFilter {
  return authStorage?.getItem(KEY) === 'mine' ? 'mine' : 'all';
}

export function useEventFilter(): [EventFilter, (value: EventFilter) => void] {
  const [filter, setFilter] = useState<EventFilter>(saved);
  function choose(value: EventFilter) {
    setFilter(value);
    authStorage?.setItem(KEY, value);
  }
  return [filter, choose];
}

/** The events to show: all of them, or those `me` shares. */
export function filterEvents<T extends { participantIds: string[] }>(
  events: T[],
  filter: EventFilter,
  me: string | undefined,
): T[] {
  return filter === 'mine' ? events.filter((e) => !!me && e.participantIds.includes(me)) : events;
}

/** The "All / My events" pills. */
export function EventFilterChips({
  value,
  onChange,
}: {
  value: EventFilter;
  onChange: (value: EventFilter) => void;
}) {
  const { t } = useTranslation();
  return (
    <ChipRow>
      <Chip
        label={t('trips.filterAll')}
        selected={value === 'all'}
        onPress={() => onChange('all')}
      />
      <Chip
        label={t('trips.filterMine')}
        selected={value === 'mine'}
        onPress={() => onChange('mine')}
      />
    </ChipRow>
  );
}
