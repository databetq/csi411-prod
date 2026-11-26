"""Matched persistence baseline for the A0–A3 nested rolling held-out samples.

No model refitting and no use of target-year information as predictors.
One-year lags were already engineered with calendar-year adjacency in ML-ready data.
"""
from __future__ import annotations
import numpy as np
import pandas as pd


def make_baseline_frames(ml_ready: pd.DataFrame, candidate_predictions: pd.DataFrame):
    eligible = candidate_predictions.loc[candidate_predictions['variant'] == 'A0'].copy()
    assert not eligible.duplicated(['target', 'district_key', 'year']).any()
    historic = ml_ready[['district_key','year_ce_start','production_lag_1_tonnes','yield_lag_1']].copy()
    joined = eligible.merge(historic, left_on=['district_key','year'], right_on=['district_key','year_ce_start'], how='left', validate='many_to_one', indicator=True)
    assert (joined['_merge'] == 'both').all(), 'Missing matching ML-ready rows'
    is_production = joined['target'].eq('Production')
    joined['predicted'] = np.where(is_production, joined['production_lag_1_tonnes'], joined['yield_lag_1']).astype(float)
    assert joined['predicted'].notna().all(), 'The persistence baseline must cover all candidate evaluation rows'
    joined['variant'] = 'BASE'
    joined['error'] = joined['predicted'] - joined['actual']
    joined['absolute_error'] = joined['error'].abs()
    pred_cols = list(candidate_predictions.columns)
    base_pred = joined[pred_cols].copy()

    def score(group):
        actual = group['actual'].to_numpy(float)
        predicted = group['predicted'].to_numpy(float)
        error = predicted - actual
        ss_total = np.square(actual - actual.mean()).sum()
        return dict(n=len(group), MAE=float(np.abs(error).mean()),
                    RMSE=float(np.sqrt(np.square(error).mean())),
                    R2=float(1 - np.square(error).sum()/ss_total) if ss_total > 0 else np.nan,
                    Bias=float(error.mean()))

    summaries = []
    yearly = []
    for target, block in base_pred.groupby('target', sort=True):
        summaries.append({'target':target,'variant':'BASE','years':6,**score(block)})
        for year, fold in block.groupby('year', sort=True):
            yearly.append({'target':target,'variant':'BASE','year':int(year),
                           'unit':'tonnes' if target=='Production' else 'kg_per_rai',**score(fold)})
    base_summary = pd.DataFrame(summaries)
    base_yearly = pd.DataFrame(yearly)
    assert base_pred.groupby('target').size().to_dict()=={'Production':1887,'Yield':1879}
    return base_pred,base_summary,base_yearly
