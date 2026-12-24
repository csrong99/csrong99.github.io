---
title: Why Siri knows when the bus is live, but not the train
description: >-
  Singapore publishes live bus arrivals but no live train times. Filling the gap
  took a timetable, an index and a day that lasts longer than 24 hours.
date: 2026-12-25
published: true
tags:
  - typescript
  - cloudflare workers
  - gtfs
---
“Hey Siri, next bus” gets a live answer. The bus is tracked by GPS, and Singapore’s Land Transport Authority (LTA) refreshes its arrival feed every 20 seconds. “Hey Siri, next train” gets an answer that begins “by the timetable”, because LTA does not publish live train arrivals.

Both answers come from [one small Cloudflare Worker](https://github.com/csrong99/public-transport-siri-integration) and three iOS Shortcuts. The bus half is mostly formatting. The train half needed a timetable that a Worker can search in one read.

## A feed that is too big to ask questions of

LTA does publish the official train timetable, as a GTFS feed. GTFS is a zip of CSV files, and it is organised by trip: this train leaves here at 06:12:00, and there at 06:14:30. The question from a phone runs the other way. It names one station and wants the next few departures.

Parsing the whole feed on each request would be wasteful, so a build script turns it inside out beforehand. It walks every trip once and files each departure under its station, line and direction. The result is one small JSON document per station in Workers KV:

```ts
interface DeparturePattern {
  line: string;
  towards: string;
  dests: string[];
  /** service_id -> sorted departure times, in seconds after midnight */
  times: Record<string, number[]>;
}
```

A request now reads the station’s document, works out which services run today, and picks the next times from sorted lists.

## Group by direction, not by route

The obvious grouping key is the GTFS route. It does not work here, because LTA’s feed has a separate route for every short working. A North South Line train that stops early at Yishun belongs to a different route from one that carries on. Grouped by route, Siri would read out several half-empty lists for the same platform.

Grouping by line and `direction_id` puts them back together. The usual destination becomes the name of the direction, and a train that ends early is marked, so Siri can say “that one ends at Yishun”.

## The day that lasts more than 24 hours

GTFS writes a train that leaves at 12:35 a.m. as `24:35:00`, on the service day that began the morning before. It is a sensible rule: the last trains on a Friday night belong to Friday’s timetable, even though the clock says Saturday.

It also means that “what runs today?” is the wrong question just after midnight. The Worker checks two service days on every request, today’s and yesterday’s, and shifts yesterday’s times back by 24 hours. The time parser has to accept hours above 23, so a standard date parser is no use:

```ts
export function parseGtfsTime(t: string | undefined): number | null {
  if (!t) return null;
  const m = /^\s*(\d{1,2}):(\d{2}):(\d{2})\s*$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
```

## When the timetable runs out

A GTFS feed has an end date. When it passes, a strict reading says that no trains run at all. The Worker instead reuses the same weekday from the feed’s last week, and Siri adds that “the timetable data is out of date”. The answer is probably still useful, and the listener knows how far to trust it.

That is the rule for the whole project. A live time, a scheduled time and a stale time can all be worth hearing, as long as the voice reading them out says which one it is.
