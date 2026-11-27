"""Rebuild auditable A0 model artifacts, year-2026 predictions and SQLite database.

Run from project root: python backend/prepare_data.py
Uses packaged data_sources by default, or a versioned R2 snapshot via --source-release. Does not use target-year labels or quality flags as predictors.
"""
from __future__ import annotations
import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from joblib import dump, load
from sklearn import __version__ as sklearn_version
try:
    from .artifacts import DB, MANIFEST, NESTED_METRICS_CSV, ROOT, data_release, file_sha256
    from .baseline import make_baseline_frames
except ImportError:
    from artifacts import DB, MANIFEST, NESTED_METRICS_CSV, ROOT, data_release, file_sha256
    from baseline import make_baseline_frames

DATA = ROOT / 'data_sources'
MODEL_VERSION = 'A0_rf_120_leaf20_seed42_refit_20261125_v2'
FORECAST_ISSUE_DATE = '2026-11-25'
CAT_FEATURES = ['province', 'district']
NUM_FEATURES = ['yield_lag_1', 'production_lag_1_tonnes', 'planted_lag_1_rai',
                'yield_mean_prev3_kg_per_rai', 'production_mean_prev3_tonnes']
FEATURES = CAT_FEATURES + NUM_FEATURES
TARGETS = {
    'Production': ('target_production_tonnes', 'eligible_common_production', 'forecast_production_tonnes'),
    'Yield': ('target_yield_kg_per_rai', 'eligible_common_yield', 'forecast_yield_kg_per_rai'),
}

def make_a0():
    prep = ColumnTransformer([
        ('numeric', SimpleImputer(strategy='median'), NUM_FEATURES),
        ('category', Pipeline([
            ('imputer', SimpleImputer(strategy='most_frequent')),
            ('onehot', OneHotEncoder(handle_unknown='ignore'))
        ]), CAT_FEATURES),
    ], remainder='drop')
    rf = RandomForestRegressor(n_estimators=120, min_samples_leaf=20,
                               random_state=42, n_jobs=-1)
    return Pipeline([('prep', prep), ('reg', rf)])

def build(data, output_root, source_release):
    models = output_root / 'models'
    outputs = output_root / 'outputs'
    database = output_root / DB.relative_to(ROOT)
    for directory in (models, outputs, database.parent):
        directory.mkdir()
    df = pd.read_csv(data / 'ml_ready_all_rows.csv')
    prior = pd.read_csv(data / 'forecast_2026_district_previous_snapshot.csv')
    obs = pd.read_csv(data / 'district_observed_clean.csv')
    chirps = pd.read_csv(data / 'rice_with_chirps.csv')
    allpred = pd.read_csv(data / 'nested_predictions_A0_A3.csv')
    summary = pd.read_csv(data / 'nested_summary_A0_A3.csv')
    fold = pd.read_csv(data / 'nested_metrics_by_year_A0_A3.csv')
    assert len(df) == 4461 and len(prior) == 322 and len(obs) == 4461
    assert not df.duplicated(['district_key','year_ce_start']).any()
    assert (df['year_ce_start'].between(2012, 2025)).all()
    assert set(prior['district_key']) == set(df['district_key'])
    new_forecast = prior.copy()
    audits = {}
    for name, (target, eligible, output) in TARGETS.items():
        train = df.loc[df[eligible].astype(bool) & df[target].notna()].copy()
        assert (train['year_ce_start'] <= 2025).all()
        mdl = make_a0()
        mdl.fit(train[FEATURES], train[target].astype(float))
        mpath = models / f'A0_{name.lower()}.joblib'
        dump(mdl, mpath, compress=3)
        eligible26 = prior['2025_source_present'].fillna(False).astype(bool)
        pred = np.maximum(0, mdl.predict(prior.loc[eligible26, FEATURES]))
        new_forecast[output] = np.nan
        new_forecast.loc[eligible26, output] = pred
        old = prior.loc[eligible26, output].to_numpy(float)
        diffs = pred - old
        audits[name] = {
            'train_rows': len(train), 'model_file': mpath.name,
            'old_sum': float(old.sum()), 'new_sum': float(pred.sum()),
            'mean_absolute_snapshot_change': float(np.abs(diffs).mean()),
            'max_absolute_snapshot_change': float(np.abs(diffs).max()),
            'model_sha256': file_sha256(mpath),
        }
        # Strict equality after save/load: guarantees backend will match deployed CSV.
        loaded = load(mpath)
        re_pred = np.maximum(0, loaded.predict(prior.loc[eligible26, FEATURES]))
        assert np.allclose(pred, re_pred, atol=1e-8, rtol=0)
        print(name, 'train=', len(train), 'new_2026_sum=', float(pred.sum()), 'avg_change_vs_prior=', float(np.abs(diffs).mean()))

    new_forecast['forecast_issue_date'] = FORECAST_ISSUE_DATE
    new_forecast['model_version'] = MODEL_VERSION
    new_forecast['source_data_cutoff'] = '2026-10-30_snapshot'
    new_forecast.to_csv(outputs / 'forecast_2026_A0_reproducible.csv', index=False,
                        encoding='utf-8-sig', lineterminator='\n')
    (outputs / NESTED_METRICS_CSV.name).write_bytes(
        (data / NESTED_METRICS_CSV.name).read_bytes().replace(b'\r\n', b'\n')
    )
    prior.to_csv(outputs / 'forecast_2026_previous_snapshot_ARCHIVE.csv', index=False, encoding='utf-8-sig')
    registry = len(prior)
    available = int((new_forecast['forecast_status'] == 'forecast_available').sum())
    assert registry == 322 and available == 316
    assert new_forecast.loc[new_forecast.forecast_status!='forecast_available', 'forecast_production_tonnes'].isna().all()
    assert len(allpred) == (1887+1879)*4
    assert allpred['year'].between(2018,2023).all()

    obs_sql = obs[['year_ce_start','season_be','province','district','district_key',
            'planted_rai','harvested_rai','production_tonnes','yield_kg_per_rai',
            'price_baht_per_kg','flags','source_cutoff_date']].copy()
    obs_sql.columns = ['year','season','province','district','district_key','planted_rai',
                       'harvested_rai','production_tonnes','yield_kg_per_rai','price_baht_per_kg','flags','source_cutoff_date']
    wx = chirps[['year_ce_start','district_key','province','district',
                 'rain_m05_mm','rain_m06_mm','rain_m07_mm','rain_m08_mm',
                 'rain_total_may_aug_mm']].copy()
    wx.columns=['year','district_key','province','district','may_mm','jun_mm','jul_mm','aug_mm','may_aug_total_mm']
    forecast_sql = new_forecast[['year_ce_start','season_be','province','district','district_key',
                                'forecast_status','forecast_production_tonnes', 'forecast_yield_kg_per_rai',
                                'production_lag_1_tonnes','yield_lag_1','planted_lag_1_rai',
                                'yield_mean_prev3_kg_per_rai','production_mean_prev3_tonnes',
                                'forecast_issue_date','model_version','2025_source_present',
                                '2025_source_quality_flags_review_only']].copy()
    forecast_sql.columns = ['year','season','province','district','district_key','status',
        'production_tonnes','yield_kg_per_rai','production_lag_1_tonnes','yield_lag_1','planted_lag_1_rai',
        'yield_mean_prev3_kg_per_rai','production_mean_prev3_tonnes','forecast_issue_date',
        'model_version','source_2025_present','source_2025_flags']
    # Baseline predictions are generated on the exact same held-out rows as A0-A3.
    # Recalculate from ML-ready lag-one features, never from the target-year labels.
    base_pred, base_summary, base_yearly = make_baseline_frames(df, allpred)
    base_pred.to_csv(outputs/'baseline_predictions_2018_2023.csv',index=False,encoding='utf-8-sig')
    base_summary.to_csv(outputs/'baseline_summary_2018_2023.csv',index=False,encoding='utf-8-sig')
    allpred = pd.concat([allpred,base_pred],ignore_index=True)
    summary = pd.concat([summary,base_summary],ignore_index=True)
    fold = pd.concat([fold,base_yearly],ignore_index=True)
    compare = allpred.copy()
    compare.columns = [c.lower() for c in compare.columns]
    score = summary.copy()
    year_metrics = fold.copy()
    with closing(sqlite3.connect(database)) as con:
        for table, frame in [('observed',obs_sql),('weather',wx),('forecast2026',forecast_sql),
                            ('model_predictions',compare),('model_summary',score),('model_yearly',year_metrics)]:
            frame.to_sql(table, con, if_exists='replace', index=False)
        con.executescript('''
            CREATE INDEX idx_obs_yearprov ON observed (year, province);
            CREATE INDEX idx_obs_district ON observed (district_key, year);
            CREATE INDEX idx_wx_yearprov ON weather (year, province);
            CREATE INDEX idx_forecast_prov ON forecast2026 (province, status);
            CREATE UNIQUE INDEX idx_forecast_key ON forecast2026 (district_key);
            CREATE INDEX idx_preds_target_year ON model_predictions (target, variant, year);
            CREATE INDEX idx_preds_location ON model_predictions (district_key, year);
        ''')
        con.commit()
    manifest = {
        'model_version': MODEL_VERSION,
        'model_family':'RandomForestRegressor A0',
        'model_settings': {'n_estimators':120,'min_samples_leaf':20,'random_state':42},
        'features':FEATURES, 'categorical_features':CAT_FEATURES,
        'numeric_features':NUM_FEATURES,
        'source_data': 'ML Ready 2012-2025 (post-revision dataset; retrospective)',
        'source_data_cutoff': '2026-10-30_snapshot',
        'forecast_issue_date':FORECAST_ISSUE_DATE,
        'forecast_season':'2569/70',
        'evaluation_protocol':'A0 Nested Rolling 2018-2023, 6 independent outer years',
        'coverage':{'registry_districts':registry,'available_districts':available,'missing_districts':registry-available},
        'old_snapshot_status': 'Archived; incompatible with reproduced A0 predictions. Do not mix versions.',
        'old_snapshot_production_total_tonnes': audits['Production']['old_sum'],
        'new_forecast_production_total_covered_tonnes': audits['Production']['new_sum'],
        'snapshot_reproducibility_audit': audits,
        'sklearn_version':sklearn_version,
        'ml_ready_sha256':file_sha256(data/'ml_ready_all_rows.csv'),
        'data_release':data_release(source_release, output_root),
        'limitations': [
          'Not an operational 2026-10-01 point-in-time forecast; generated 2026-11-25 from 2026-10-30 historical snapshot.',
          'Forecast covers 316 of 322 district registry rows; totals exclude six missing districts.',
          'Past-season revised data and incomplete district-year coverage may bias retrospective estimates.',
          'Yield forecast and production forecast are separate regressions and are not forced to reconcile.',
        ],
    }
    (models/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    return manifest

def create(source_release=None):
    with TemporaryDirectory(prefix=".rice-release-", dir=ROOT) as temp:
        staging = Path(temp)
        data = DATA
        if source_release:
            from backend.r2 import download_sources

            data = staging / "data_sources"
            data.mkdir()
            download_sources(source_release, data)
        manifest = build(data, staging, source_release)
        for directory in ("outputs", "models", "backend"):
            target = ROOT / directory
            target.mkdir(exist_ok=True)
            for path in (staging / directory).iterdir():
                if path.name != MANIFEST.name:
                    path.replace(target / path.name)
        (staging / MANIFEST.relative_to(ROOT)).replace(MANIFEST)
        return manifest


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-release", help="Download this source snapshot from R2 before building.")
    args = parser.parse_args()
    if args.source_release and not __package__:
        parser.error("Use python -m backend.prepare_data --source-release RELEASE")
    m=create(args.source_release)
    print('Created database',DB,'size:',DB.stat().st_size)
    print('Total:',m['new_forecast_production_total_covered_tonnes'])
