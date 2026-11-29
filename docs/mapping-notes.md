# How I Built the Palmer Map

I started with a simple question. If one part of a fairway plays softer than another, could I spot that from imagery and terrain before I ever hit a shot there? A course-wide heatmap gave a misleading answer because greens, fairways, and rough have different surfaces. I ended up comparing each location with other locations on the same surface.

## The earlier nine-hole prototype

I drew and reviewed boundaries for greens, fairways and tees, and nearby rough. I aligned the masks, the aerial imagery, and the terrain layers, then built a reference distribution for each surface. The score was the difference between estimated drying and wetting-retention response, standardized within each surface. I counted each eligible source pixel once and kept missing values out of the comparison.

The basemap for this prototype used USDA NAIP imagery from January 2023. I also checked whether the direction of the terrain-based signal agreed with a separate Sentinel-2 canopy-moisture proxy. The satellite pixels were much coarser, and some greens were too small to get enough uncontaminated observations. That check helped flag where the two sources agreed or disagreed. To find out how well the map predicts actual firmness, I would need measurements taken on the course at the same locations and times.

## What I learned about evaluating the boundaries

In one segmentation experiment, a candidate model improved held-out mean intersection over union from 59.87% to 61.43%, while boundary F1 fell from 8.10% to 5.75%. I kept the existing model. A misplaced edge can put rough in the fairway’s reference group, which changes the comparison, even when the overall overlap score looks better. I evaluated model performance with course- or hole-level holdouts because neighboring pixels are closely related.

These notes describe the earlier nine-hole research prototype. The [public Palmer demo](https://jaikritbhattacharya.github.io/homecourse-ai-palmer/?hole=3) and [yardage book](palmer-course-yardage-book.pdf) cover all 18 holes.
