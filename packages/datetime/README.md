<!-- readme-type: library -->

# @williamthorsen/toolbelt.datetime

Date and time utilities.

<!-- section:release-notes --><!-- /section:release-notes -->

## Installation

```sh
pnpm add @williamthorsen/toolbelt.datetime
```

Requires Node.js 24 or later.

## Usage

```ts
import { formatRelativeTime } from '@williamthorsen/toolbelt.datetime/proposed';

formatRelativeTime('2026-11-19T12:00:00Z', Date.parse('2026-11-22T12:00:00Z'), { locale: 'en' }); // '3 days ago'
```

`formatRelativeTime` describes a time relative to `now` in the largest unit that the elapsed time reaches, such as "yesterday" or "in 2 hours". The caller passes `now` rather than the function reading the clock, so that one value renders a whole table and a test controls time.

```ts
import { formatCalendarSpan, measureCalendarSpan } from '@williamthorsen/toolbelt.datetime/proposed';

formatCalendarSpan(measureCalendarSpan('2024-01-31', '2025-03-05')); // '1 year, 1 month, 5 days'
```

`measureCalendarSpan` counts the whole years, months, and days between two `YYYY-MM-DD` days, and `formatCalendarSpan` renders the result. Use them for a span between calendar days, whose months and years vary in length; `formatDuration` measures in fixed-length units and misstates such a span.

```ts
import { addDays, countDaysSinceEpoch } from '@williamthorsen/toolbelt.datetime/proposed';

countDaysSinceEpoch('2026-12-25') - countDaysSinceEpoch('2026-12-14'); // 11
addDays('2024-02-28', 1); // '2024-02-29'
```

`countDaysSinceEpoch` counts the days from 1970-01-01 to a `YYYY-MM-DD` day, so that the days between two days are a subtraction, and `addDays` moves a day by a whole number of days. Both ignore time zones and reject an impossible date, such as `2025-02-30`, rather than roll it over. Use them for a count of days; `measureCalendarSpan` breaks a span into years, months, and days.

These exports are in the `/proposed` tier, and their shape may change in any release.
