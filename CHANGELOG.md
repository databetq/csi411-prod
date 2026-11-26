# Dashboard v4 — 25 พ.ย. 2569

- Toggle overview chart between annual total production (tonnes/million tonnes) and weighted yield (kg/rai)
- Correct Y-axis number formatting and hover values; expandable historical table for all 14 years
- Add persistence Baseline on exactly the same district-years used by A0–A3 (1,887 Production / 1,879 Yield observations)
- Add 4 Baseline metrics (MAE, RMSE, R², Bias), 6 annual scores, province filters, selectable Baseline and CSV export
- Explain all 7 Model A0 features and leakage-safe lag construction in Thai
- Clarify R² is not accuracy percentage and negative values are legitimate
- Preserve saved A0 models and Forecast 2026; no refitting or changes to forecast numbers
- Backend 12 pytest tests passed; React Chromium interaction tests passed
