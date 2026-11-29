# Home Course AI at Palmer

[Open the Palmer Course demo](https://jaikritbhattacharya.github.io/homecourse-ai-palmer/?hole=3) · [Download the 18-hole yardage book](docs/palmer-course-yardage-book.pdf)

In college tournaments I often had only part of a practice round to learn an unfamiliar course. I built Home Course AI to see what I could figure out before I got there. The Palmer demo covers all 18 holes at Reunion Resort and lets you compare tee-shot options using your own carry distances and shot widths.

The map shows relative firm and soft tendencies inferred from terrain and displays them over aerial imagery. I’ve also explored multispectral imagery as a way to check for moisture patterns. The map values are estimates of relative conditions. The simulator uses shot dispersion, estimated rollout, and mapped hazards to compare clubs and aim points, with 5,000 final simulated shots per selected variant.

## Run locally

From the repository root, start a local server and open `http://localhost:8000/?hole=3`.

```sh
python3 -m http.server 8000
```

- [Course data and map layers](assets/) contain the Palmer demo inputs and imagery.
- [Simulation](simulation.mjs) and [map geometry](map-geometry.mjs) handle shot modeling and spatial calculations.
- [Weather](weather.mjs) and [yardage book](yardage-book.mjs) handle the weather display and PDF export.

[Mapping notes](docs/mapping-notes.md) explain the earlier nine-hole experiment and what I learned from checking the surface boundaries.
