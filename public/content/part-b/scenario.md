# "Sailaab Alert": a flood early-warning and evacuation system for Sohanabad District

*The district is fictional; the conditions are drawn from real flood seasons in Pakistan.*

Sohanabad is a fictional district of 1.8 million people on the right bank of the Indus. In the 2025 monsoon, a flash flood from hill torrents reached 23 villages with less than 40 minutes of warning. Forty-one people died. A government inquiry could not agree on the cause. The candidates are a failed river gauge, a forecasting model that under-predicted rainfall, a warning that sat unforwarded in a WhatsApp group overnight, or villagers ignoring it because three earlier alerts that season were false alarms.

The Provincial Disaster Management Authority (PDMA) has hired your team to design and build Sailaab Alert before the next monsoon, 9 months from now. The system must detect flood risk, forecast it, warn people and coordinate evacuation.

## What exists today

- 14 telemetry river and rain gauges. Six go offline regularly because of power cuts, theft or vandalism.
- Weather radar and satellite rainfall estimates from the national meteorological service. The satellite data arrives about 3 hours late.
- Upstream barrage and dam releases, reported by phone call or WhatsApp message, not by any data feed.
- Ten years of incomplete gauge records, kept in spreadsheets with inconsistent formats.
- A district IT cell of 4 staff with basic networking skills. Rescue 1122 runs its own dispatch software, which has no API.

## The people involved

- About 62% of residents are rural. Saraiki, Sindhi, Balochi and Urdu are spoken. Adult literacy is low, especially among women, and many women do not own a phone.
- Feature phones are common. During floods, mobile coverage and power fail for 8–12 hours at a time.
- Mosque loudspeakers and local notables are trusted sources of information.
- In 2025, a fake WhatsApp "dam burst" alert caused a panicked night-time evacuation in which several people were hurt.
- Some influential landowners pressure officials over which embankments are breached to relieve water. Warning and evacuation decisions affect whose land floods.

## What the stakeholders want (they disagree)

- **PDMA:** at least 6 hours of warning for every at-risk village, and no more than 1 false alarm per season.
- **Deputy Commissioner:** one dashboard showing which villages to evacuate, with a clear record of who decided what.
- **Rescue 1122:** boat and team positions fed into their dispatch system.
- **Telecom operators:** any SMS or cell-broadcast alerts must follow telecom regulator rules and be authorised by government.
- **Development partners and NGOs:** open data, inclusion of women and persons with disabilities, and low running costs.
- **Residents:** warnings they understand and trust, and safe routes to shelters that admit their livestock.

## Constraints

- Capital budget PKR 90 million; running budget PKR 15 million a year.
- Location and phone data on residents must be protected under national data-protection rules and the telecom regulator's rules.
- Sensor stations must run off-grid and survive floods. Equipment failing in the field must not become e-waste in rivers.
- The system must keep working, in some form, when the internet, power and mobile networks are down.
