# Timing audit, December 2026

Every plant on the site was checked, half-month by half-month, against three local guides, then against Chapel Hill freeze dates, soil temperature, daylight and days to harvest. The result is in [`phone/data.js`](../phone/data.js). **The live site's own data hasn't changed.** This file and [`timing-audit.json`](timing-audit.json) hold everything needed to change it.

| Guide | Crops | Old dates | Audited dates |
| --- | --- | --- | --- |
| NC State central NC calendar, planting | 55 | 95% | 93% |
| Piedmont growers' guide (Jones and Roos), planting | 41 | 89% | 93% |
| 2026 Southeast handbook, planting | 44 | 89% | 90% |
| Piedmont growers' guide, harvest | 41 | 82% | 96% |

The score is the share of half-months that agree, give or take two weeks. "Growers" below is the growers' guide and "general" is ordinary garden knowledge with no local table behind it. The growers' guide was read through a Durham school garden reprint, because its own PDF wouldn't open.

New code: `hc` means a harvest that needs a cover.

| Plant | Plant or sow | Pick | Pick, under cover | What changed | Backed by |
| --- | --- | --- | --- | --- | --- |
| Arugula | Feb 1–Mar 31, Aug 1–Sep 30 | Mar 16–May 31, Sep 16–Dec 15 | Dec 16–Dec 31 | Spring picking runs through May, and fall picking runs to New Year’s instead of stopping in October. Fall sowing can start in early August. | growers, NC State |
| Asparagus | Feb 16–Mar 31 | Apr 1–May 31 | — | Crowns go in by the end of March. | NC State, handbook |
| Basil | Mar 16–Jul 31 | May 16–Oct 15 | Oct 16–Oct 31 | Picks until frost. The old dates stopped in mid-September. | growers, freeze |
| Beans, bush | Apr 16–Aug 15 | Jun 1–Oct 31 | — | You can sow straight through mid-August. Closed two gaps that made no sense. | growers, NC State, days to harvest |
| Beans, pole | Apr 16–Aug 15 | Jun 16–Oct 31 | — | Picks through October. | growers, days to harvest |
| Beets | Feb 1–Apr 15, Aug 1–Oct 15 | Apr 16–Jun 15, Oct 1–Nov 15 | Mar 1–Mar 31, Nov 16–Dec 15 | Dropped late April and mid-October sowing. Covered fall beets give a second harvest in March. | growers, handbook, daylight |
| Blackberries | Feb 16–Apr 15, Oct 1–Nov 30 | Jun 1–Jul 31 | — | Nothing. The dates held up. | — |
| Blueberries | Feb 16–Apr 15, Oct 1–Nov 15 | Jun 1–Jul 31 | — | Nothing. The dates held up. | — |
| Bok choy | Feb 1–Mar 31, Jul 16–Oct 15 | Apr 16–May 15, Sep 16–Nov 15 | Nov 16–Dec 15 | Spring transplanting can start March 1. Fall picking runs to mid-December, covered from mid-November. | growers |
| Borage | Apr 1–May 15 | — | — | Nothing. The dates held up. | — |
| Broccoli | Jan 16–Mar 31, Jul 1–Sep 15, Oct 1–Oct 15 | May 1–Jun 15, Oct 1–Nov 30 | Dec 1–Dec 15 | Spring transplanting ends March 31, so heads form before the heat. Fall cutting runs to mid-December. | growers, days to harvest |
| Brussels sprouts | May 16–Aug 31 | Feb 16–Feb 28, Nov 16–Nov 30 | Dec 1–Feb 15 | Harvest runs from mid-November to the end of February. The old dates started too early and quit at New Year’s. | growers |
| Bulb onions | Sep 16–Oct 31, Dec 1–Mar 31 | May 16–Jul 15 | — | Transplanting stops by April 1. Bigger bulbs come from getting them in early. Green-top onions count from mid-May. | growers, handbook |
| Cabbage | Jan 16–Apr 15, Jul 1–Oct 15 | Mar 1–Mar 15, May 1–Jun 15, Oct 1–Dec 15 | Dec 16–Feb 28 | Fall cabbage holds in the garden to mid-March. The old dates stopped in mid-November. | growers |
| Calendula | Feb 16–Apr 15, Sep 16–Oct 31 | — | — | Nothing. The dates held up. | — |
| Cantaloupe | Apr 1–Jul 15 | Jun 16–Oct 15 | — | Closed an odd gap in late September. | growers |
| Carrots | Feb 1–Mar 31, Jun 16–Oct 15 | May 1–Jun 30, Oct 1–Nov 30 | Dec 1–Mar 31 | Leave fall carrots in the ground and dig them all winter, to April. Summer digging now ends in June, since spring carrots are done by then. | growers, days to harvest, daylight |
| Cauliflower | Jan 16–Mar 31, Jul 1–Oct 15 | May 1–Jun 15, Oct 1–Nov 30 | — | Spring planting ends March 31, because heat ruins the heads. Late fall plantings finish by the end of November. | handbook, days to harvest |
| Celery | Feb 16–May 15, Jun 16–Aug 15, Dec 1–Jan 31 | Apr 16–Jun 15, Sep 16–Nov 15 | — | Indoor starts now line up with the two times you can plant it. Picking starts later, since it needs closer to three months here. | NC State, days to harvest |
| Chamomile | Mar 16–May 15 | — | — | Nothing. The dates held up. | — |
| Chard | Jan 16–Apr 30, Jun 16–Sep 15 | Mar 1–Jul 15, Sep 1–Nov 15 | Nov 16–Dec 15 | Plants that make it through winter give you a second harvest from March. | growers |
| Chinese cabbage | Feb 16–Mar 31, Aug 1–Oct 15 | May 1–May 31, Oct 16–Nov 30 | — | Fall heads run through November. | days to harvest |
| Chives | Feb 1–Apr 15 | Mar 16–Oct 31 | — | Chives keep growing until frost, not just to mid-June. | general |
| Cilantro | Feb 1–Mar 31, Aug 16–Oct 31 | Feb 16–May 31, Oct 1–Dec 15 | Dec 16–Feb 15 | Cold doesn’t bother it. Fall cilantro picks from October to April. | growers |
| Collards | Jan 1–Oct 31 | Feb 16–Mar 15, Apr 16–Dec 15 | Dec 16–Feb 15 | Picking runs through winter to mid-March instead of stopping in early December. | growers |
| Cucumbers | Apr 1–Aug 15 | Jun 1–Oct 15 | — | Picking runs to mid-October. | growers, days to harvest |
| Dill | Feb 16–Apr 15, Aug 1–Sep 15 | Apr 1–Jun 15, Sep 16–Nov 15 | Nov 16–Dec 15 | Fall picking runs to mid-December, covered from mid-November. | growers |
| Echinacea | Feb 16–Mar 31, May 1–Jun 15 | — | — | Nothing. The dates held up. | — |
| Eggplant | Mar 1–Apr 15, May 1–Jun 15 | Jul 16–Oct 15 | Oct 16–Oct 31 | Transplanting moved to May 1. Eggplant sulks in soil under 65°. Picking runs through October. | soil and heat, growers, handbook |
| Fennel | Mar 1–Apr 30, Jul 1–Aug 31 | May 1–Jun 30, Sep 1–Nov 30 | — | Took out the gaps and overlaps. Each sowing now has a harvest 60 to 90 days later. | days to harvest |
| Field peas | Apr 16–Aug 15 | Jun 16–Oct 31 | — | Added an August sowing. Both state sources use it, and it beats frost. | NC State, handbook, days to harvest |
| Garlic | Oct 1–Nov 30 | May 16–Jun 30 | — | Plant October and November. Digging moved two weeks earlier, to May 15 through the end of June. | growers, handbook |
| Ginger | May 1–Jun 15 | Oct 1–Oct 31 | — | Added the harvest, which was missing: October, before the first freeze. | freeze |
| Green onions | Feb 1–Mar 31, Aug 16–Sep 15 | Apr 1–Jun 15, Oct 1–Nov 30 | — | Fall picking runs through November. Dropped the early April planting, which local growers skip. | growers |
| Head lettuce | Jan 16–Apr 30, Jul 1–Oct 15 | Apr 1–May 31, Sep 16–Nov 15 | Nov 16–Dec 15 | Spring heads run through May. Fall heads run to mid-December under a cover. | growers |
| Kale | Jan 1–Mar 31, Jul 1–Nov 15 | Feb 16–May 31, Sep 16–Dec 15 | Dec 16–Feb 15 | Fall kale keeps going all winter, into April. The old dates stopped at New Year’s. | growers |
| Kohlrabi | Jan 16–Apr 30, Aug 1–Sep 15 | Apr 1–Jun 15, Sep 1–Nov 30 | — | Planting ends in April, since summer ones turn woody. Fall picking runs through November. | soil and heat, days to harvest |
| Lavender | Feb 1–Mar 15, Apr 16–May 15, Sep 16–Oct 15 | — | — | Nothing. The dates held up. | — |
| Leaf lettuce | Jan 1–Apr 30, Jul 1–Nov 15 | Mar 16–Jun 15, Sep 1–Nov 30 | Feb 1–Mar 15, Dec 1–Dec 15 | Added a November sowing under cover that feeds you from February. Fall picking runs to mid-December. | growers |
| Leeks | Jan 16–Mar 15, Apr 1–May 15 | Mar 1–Mar 15, Oct 1–Dec 15 | Dec 16–Feb 28 | This one was badly off. Leeks planted in April are a fall and winter crop here, October to mid-March, not a summer one. | growers, days to harvest |
| Lima beans, bush | Apr 16–Jul 31 | Jun 16–Oct 15 | — | The July sowing runs into early October. | days to harvest |
| Lima beans, pole | Apr 16–Jun 15, Jul 1–Jul 31 | Jul 1–Oct 15 | — | Harvest starts in July. None of them are ready in June. | days to harvest |
| Marigolds | Mar 16–Jun 15 | — | — | Nothing. The dates held up. | — |
| Mint | Mar 16–Apr 30, Sep 16–Oct 15 | Apr 1–Nov 15 | — | Picks until hard frost. | general |
| Moonflower | Mar 1–Apr 15, May 1–May 31 | — | — | Nothing. The dates held up. | — |
| Mustard | Feb 16–Apr 15, Aug 1–Sep 30 | Feb 16–May 31, Sep 1–Dec 15 | Dec 16–Feb 15 | Dropped May to July sowing, which bolts and turns bitter. Fall mustard lasts through winter into April. | growers, soil and heat |
| Nasturtium | Mar 16–May 15 | — | — | Frost kills it, so planting moved to mid-April. | freeze |
| Okra | Apr 16–Jun 15, Aug 1–Aug 15 | Jul 16–Oct 31 | — | Picks through October. Dropped the late August sowing, which runs into frost. | growers, freeze |
| Oregano | Apr 1–May 15, Sep 16–Oct 15 | Apr 16–Nov 15 | — | Picks until hard frost. | general |
| Parsley | Jan 16–Apr 15, Jul 16–Sep 30 | Feb 16–Mar 31, Apr 16–Jun 30, Sep 1–Dec 15 | Dec 16–Feb 15 | Picks all winter and into April. Spring plants last to July. | growers |
| Parsnips | Mar 16–May 15, Aug 1–Sep 30 | Feb 16–Mar 15, Nov 1–Dec 15 | Dec 16–Feb 15 | Harvest moved to November through mid-March. Frost is what makes them sweet, so July was a waste of a parsnip. | growers, handbook |
| Peas, bush | Feb 1–Mar 31, Aug 16–Sep 15 | Apr 16–May 31, Oct 16–Nov 15 | — | Fall sowing moved two weeks earlier to beat the first freeze. Spring sowing ends April 1. | growers, freeze, days to harvest |
| Peas, vining | Feb 1–Mar 31, Aug 1–Aug 31 | May 1–Jun 15, Oct 16–Nov 15 | — | Fall sowing moved to August so pods fill before the November freeze. | growers, freeze, days to harvest |
| Peppers | Feb 16–Mar 31, May 1–Jun 15 | Jul 16–Oct 31 | Nov 1–Nov 15 | Transplanting moved from April 16 to May 1. Late April nights here average 49° and the soil is barely 60°. Picking now runs to frost. | soil and heat, growers, freeze |
| Potatoes | Feb 16–Mar 31 | Jun 1–Jul 15 | — | Planting ends March 31. All three guides agree that April is late. | growers, NC State, handbook |
| Pumpkins | Jun 1–Jul 15 | Oct 1–Nov 15 | — | Sow in June, or by July 10 at the latest. April pumpkins would be ripe in August and mush by Halloween. | handbook, days to harvest |
| Radishes | Feb 16–Apr 15, Aug 16–Oct 15 | Mar 16–May 15, Sep 1–Nov 30 | — | First picking moved to late March, since cold soil slows them down. Fall picking runs through November. | growers, days to harvest |
| Rosemary | Apr 16–May 15, Sep 16–Oct 15 | all year | — | It’s evergreen here, so pick any time. | general |
| Rutabaga | Feb 1–Apr 15, Jul 1–Sep 30 | May 1–Jun 15, Oct 1–Dec 15 | Dec 16–Jan 15 | Fall roots hold past New Year’s. | general |
| Sage | Feb 16–Mar 15, Apr 16–May 15, Sep 16–Oct 15 | all year | — | Added the harvest, which was missing. It’s evergreen here, so pick any time. | general |
| Snap peas, bush | Feb 1–Mar 31, Aug 16–Sep 15 | Apr 16–May 31, Oct 16–Nov 15 | — | Fall sowing moved two weeks earlier. A late September sowing would flower right into the first freeze. Spring sowing ends April 1. | growers, freeze, days to harvest |
| Snap peas, pole | Feb 1–Mar 31, Aug 1–Aug 31 | May 1–Jun 15, Oct 16–Nov 15 | — | These take 65 to 70 days, so fall sowing moved to August to beat the November freeze. | growers, freeze, days to harvest |
| Snapdragons | Jan 16–Apr 30, Jul 16–Aug 15, Sep 1–Oct 15 | — | — | Fall plants need a summer start indoors, which was missing. Spring ones can go out in late March, since they like it cool. | days to harvest, general |
| Spinach | Feb 1–Mar 31, Aug 16–Nov 15 | Mar 1–May 15, Oct 1–Nov 30 | Feb 1–Feb 28, Dec 1–Dec 31 | Added the best trick local growers have: sow under cover from late October, then pick from February. Dropped April sowing, which mostly just bolts. | growers, soil and heat |
| Stock | Feb 16–Apr 30 | — | — | Nothing. The dates held up. | — |
| Strawberries | Mar 1–Apr 30, Sep 16–Oct 15 | Apr 16–May 31 | — | Added the harvest, which was missing: late April through May. | general |
| Summer squash | Apr 1–Aug 15 | May 16–Oct 15 | — | Planting moved to mid-April, when the freeze risk drops to 1 year in 10. Picking runs to mid-October. | freeze, growers, soil and heat |
| Sunflowers | Apr 1–Jul 15 | — | — | You can keep sowing to early July and still beat frost, even with the slow ones. | freeze, days to harvest |
| Sweet corn | Mar 16–May 31 | Jun 16–Sep 15 | — | A late May sowing isn’t ready until late August. | days to harvest |
| Sweet potatoes | May 1–Jul 15 | Sep 16–Oct 31 | — | Dig them all by the end of October. Cold soil rots them. | growers, freeze |
| Thyme | Apr 1–May 15, Sep 16–Oct 15 | all year | — | It’s evergreen here, so pick any time. | general |
| Tomatoes | Mar 1–Jun 30 | Jun 16–Oct 15 | Oct 16–Oct 31 | Picking runs through October instead of stopping mid-month. Added a late April start for a second round. | growers, freeze |
| Turnips | Feb 1–Apr 15, Aug 1–Sep 15 | Mar 16–Jun 15, Sep 16–Dec 15 | Dec 16–Jan 15 | Dropped May and June sowing, which goes woody and hot. Fall roots hold past New Year’s. | soil and heat, general |
| Watermelon | Apr 1–Jul 15 | Jul 1–Oct 15 | — | Closed an odd gap in late September. | growers |
| Winter squash | Apr 1–Jul 31 | Jul 16–Oct 31 | — | Dropped August planting, which freezes before it’s ripe. Harvest starts mid-July and ends before frost. | growers, freeze, days to harvest |
| Yarrow | Feb 16–May 15, Sep 1–Oct 15 | — | — | Nothing. The dates held up. | — |
| Zinnias | Mar 16–Jul 31 | — | — | Nothing. The dates held up. | — |
