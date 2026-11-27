"""FastAPI + SQLite REST interface for an auditable Thai rice NE A0 dashboard."""
from __future__ import annotations
import json
import os
import sqlite3
from contextlib import closing
from functools import lru_cache
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, RedirectResponse
from joblib import load
from .artifacts import DB, FORECAST_CSV, MANIFEST, NESTED_METRICS_CSV, ROOT
from .r2 import signed_download

app = FastAPI(title='Rice NE Intelligence — A0', version='4.0.0',
              description='Historical rice production (2012–2025), A0 nested validation, and the reproducible 2026 forecast.')


def db():
    if not DB.is_file():
        raise HTTPException(503, 'Database missing. Run python backend/prepare_data.py first.')
    conn = sqlite3.connect(DB.as_uri() + '?mode=ro', uri=True)
    conn.row_factory = sqlite3.Row
    return conn


def rows(sql, args=()):
    with closing(db()) as conn:
        return [dict(r) for r in conn.execute(sql, args).fetchall()]


def row(sql, args=()):
    with closing(db()) as conn:
        result = conn.execute(sql, args).fetchone()
        return dict(result) if result else None


def build_where(conditions):
    pieces=[]; params=[]
    for col,val in conditions:
        if val is not None and val != '':
            pieces.append(f'{col}=?')
            params.append(val)
    return (' WHERE '+' AND '.join(pieces)) if pieces else '', params


def manifest():
    return json.loads(MANIFEST.read_text(encoding='utf-8'))


@app.get('/api/health')
def health():
    chk=row('SELECT COUNT(*) as n FROM observed')
    release = manifest()
    return {'status':'ok','service':'rice-ne-a0-fullstack','db_records':chk['n'],
            'model_version':release['model_version'],
            'data_release':release.get('data_release', {}).get('id')}


@app.get('/api/meta')
def meta():
    m=manifest()
    return {'name':'Rice NE Intelligence','years':list(range(2012,2026)),
            'district_registry':322,'provinces_count':20,
            'forecast_year':2026,'forecast_covered':316,'forecast_total_tonnes':m['new_forecast_production_total_covered_tonnes'],
            'model_version':m['model_version'],'forecast_issue_date':m['forecast_issue_date'],
            'snapshot_cutoff':m['source_data_cutoff'],
            'limitations':m['limitations']}


@app.get('/api/filters')
def filters(province:Optional[str]=None):
    provinces=[r['province'] for r in rows('SELECT DISTINCT province FROM observed ORDER BY province')]
    where, args=build_where([('province',province)])
    districts=rows('SELECT district,district_key,province FROM observed'+where+' GROUP BY district_key ORDER BY province,district',args)
    return {'years':list(range(2012,2026)),'provinces':provinces,'districts':districts}


@app.get('/api/overview')
def overview(year:int=Query(2025,ge=2012,le=2025), province:Optional[str]=None):
    where,args=build_where([('year',year),('province',province)])
    r=row('''SELECT COUNT(*) n_districts, COUNT(DISTINCT province) n_provinces,
           SUM(production_tonnes) production_tonnes, SUM(planted_rai) planted_rai,
           SUM(harvested_rai) harvested_rai,
           SUM(CASE WHEN flags IS NOT NULL AND TRIM(flags)!='' THEN 1 ELSE 0 END) flagged_rows,
           SUM(CASE WHEN yield_kg_per_rai IS NULL THEN 1 ELSE 0 END) missing_yield_rows
           FROM observed'''+where, args)
    r['year']=year
    r['province']=province
    r['weighted_yield_kg_per_rai']=(r['production_tonnes']*1000/r['harvested_rai'] if r['harvested_rai'] else None)
    return r


@app.get('/api/trend')
def trend(province:Optional[str]=None, district_key:Optional[str]=None):
    where,args=build_where([('province',province),('district_key',district_key)])
    data=rows('''SELECT year,COUNT(*) n_districts,SUM(production_tonnes) production_tonnes,
        SUM(planted_rai) planted_rai,SUM(harvested_rai) harvested_rai,
        ROUND(1000.0*SUM(production_tonnes)/NULLIF(SUM(harvested_rai),0),2) weighted_yield
        FROM observed'''+where+' GROUP BY year ORDER BY year',args)
    return data


@app.get('/api/province-ranking')
def province_ranking(year:int=Query(2025,ge=2012,le=2025)):
    return rows('''SELECT province,COUNT(*) n_districts,SUM(production_tonnes) production_tonnes,
           SUM(planted_rai) planted_rai,
           ROUND(1000.0*SUM(production_tonnes)/NULLIF(SUM(harvested_rai),0),2) weighted_yield
           FROM observed WHERE year=? GROUP BY province ORDER BY production_tonnes DESC''',(year,))


@app.get('/api/district-ranking')
def district_ranking(year:int=Query(2025,ge=2012,le=2025),province:Optional[str]=None,
                     limit:int=Query(50,ge=1,le=322)):
    where,args=build_where([('year',year),('province',province)])
    return rows('''SELECT district_key,province,district,production_tonnes,yield_kg_per_rai,
                 planted_rai,harvested_rai,flags FROM observed'''+where+
                ' ORDER BY production_tonnes DESC LIMIT ?',args+[limit])


@app.get('/api/district-history')
def district_history(district_key:str):
    data=rows('''SELECT year,production_tonnes,yield_kg_per_rai,planted_rai,harvested_rai,flags
                  FROM observed WHERE district_key=? ORDER BY year''',(district_key,))
    if not data: raise HTTPException(404, 'District not found')
    return data


@app.get('/api/forecast/summary')
def forecast_summary(province:Optional[str]=None):
    where,args=build_where([('province',province)])
    r=row('''SELECT COUNT(*) registry_count,
        SUM(CASE WHEN status='forecast_available' THEN 1 ELSE 0 END) available_count,
        SUM(CASE WHEN status!='forecast_available' THEN 1 ELSE 0 END) missing_count,
        SUM(production_tonnes) covered_production_tonnes,
        AVG(yield_kg_per_rai) mean_district_yield_unweighted
        FROM forecast2026'''+where,args)
    r['coverage_pct'] = 100*r['available_count']/r['registry_count'] if r['registry_count'] else 0
    r['province']=province
    r['year']=2026
    r['note']='ยอดผลผลิตรวมเฉพาะอำเภอที่พยากรณ์ได้ ไม่ใช่ยอดสมบูรณ์ของทั้งภาคหรือจังหวัดที่ coverage < 100%'
    return r


@app.get('/api/forecast/provinces')
def forecast_provinces():
    return rows('''SELECT province,COUNT(*) registry_count,
        SUM(CASE WHEN status='forecast_available' THEN 1 ELSE 0 END) available_count,
        SUM(CASE WHEN status!='forecast_available' THEN 1 ELSE 0 END) missing_count,
        SUM(production_tonnes) covered_production_tonnes,
        AVG(yield_kg_per_rai) mean_district_yield_unweighted
        FROM forecast2026 GROUP BY province ORDER BY covered_production_tonnes DESC''')


@app.get('/api/forecast/districts')
def forecast_districts(province:Optional[str]=None,status:Optional[str]=None,q:Optional[str]=None,
                       limit:int=Query(400,ge=1,le=400)):
    allowed={'forecast_available','missing_2025_source_row'}
    if status and status not in allowed:raise HTTPException(422,'Unknown forecast status')
    where,args=build_where([('province',province),('status',status)])
    if q:
        where += (' AND ' if where else ' WHERE ')+'(district LIKE ? OR province LIKE ?)'
        args.extend([f'%{q}%',f'%{q}%'])
    return rows('''SELECT province,district,district_key,status,production_tonnes,yield_kg_per_rai,
                production_lag_1_tonnes,yield_lag_1,source_2025_present,source_2025_flags,
                forecast_issue_date,model_version
                FROM forecast2026'''+where+' ORDER BY CASE WHEN status="forecast_available" THEN 0 ELSE 1 END, production_tonnes DESC LIMIT ?',args+[limit])


@app.get('/api/forecast/district')
def forecast_district(district_key:str):
    data=row('SELECT * FROM forecast2026 WHERE district_key=?',(district_key,))
    if not data: raise HTTPException(404,'District not found')
    return data


def _scored_rows(target: str, province: str, by_year: bool = False):
    # Metrics on the exact validation predictions within the requested province.

    # Models were trained on the regional data; this endpoint only filters their
    # stored out-of-fold predictions for evaluation. It never refits on a province.
    records = rows('''SELECT variant, year, actual, predicted FROM model_predictions
                      WHERE target=? AND province=?''', (target, province))
    groups = {}
    for r in records:
        k = (r['variant'], int(r['year'])) if by_year else (r['variant'],)
        groups.setdefault(k, []).append((float(r['actual']), float(r['predicted'])))
    result = []
    for key, pairs in groups.items():
        actual = np.array([r[0] for r in pairs], dtype=float)
        pred = np.array([r[1] for r in pairs], dtype=float)
        err = pred - actual
        denominator = float(np.sum((actual - actual.mean()) ** 2))
        r2 = 1.0 - float(np.sum(err ** 2)) / denominator if denominator > 0 else None
        item = dict(target=target, variant=key[0], n=len(pairs),
                    MAE=float(np.mean(np.abs(err))),
                    RMSE=float(np.sqrt(np.mean(err ** 2))),
                    R2=r2, Bias=float(np.mean(err)))
        if by_year:
            item['year'] = key[1]
        else:
            item['years'] = '2018–2023'
        result.append(item)
    return sorted(result, key=lambda r: ((r.get('year') or 0), r['variant']))


@app.get('/api/model/summary')
def model_summary(target:Optional[str]=None, province:Optional[str]=None):
    if target and target not in {'Production','Yield'}:
        raise HTTPException(422,'Target must be Production or Yield')
    if province:
        if target:
            return _scored_rows(target, province)
        return _scored_rows('Production', province) + _scored_rows('Yield', province)
    where,args=build_where([('target',target)])
    return rows('SELECT target,variant,years,n,MAE,RMSE,R2,Bias FROM model_summary'+where+' ORDER BY target,MAE',args)


@app.get('/api/model/yearly')
def model_yearly(target:str='Production',province:Optional[str]=None):
    if target not in {'Production','Yield'}:
        raise HTTPException(422,'Target must be Production or Yield')
    if province:
        return _scored_rows(target,province,by_year=True)
    return rows('SELECT * FROM model_yearly WHERE target=? ORDER BY year,variant',(target,))


@app.get('/api/model/predictions')
def model_predictions(target:str='Production',variant:str='A0',year:Optional[int]=Query(None,ge=2018,le=2023),
                      province:Optional[str]=None, limit:int=Query(600,ge=1,le=2500)):
    if target not in {'Production','Yield'} or variant not in {'BASE','A0','A1','A2','A3'}:
        raise HTTPException(422,'Unknown target or model variant')
    where,args=build_where([('target',target),('variant',variant),('year',year),('province',province)])
    return rows('''SELECT year,province,district,district_key,actual,predicted,error,absolute_error,
                  quality_flags_review_only FROM model_predictions'''+where+
                ' ORDER BY year, province, district LIMIT ?',args+[limit])


@app.get('/api/weather/yearly')
def weather_yearly(province:Optional[str]=None):
    where,args=build_where([('province',province)])
    return rows('''SELECT year, COUNT(*) n_districts,AVG(may_aug_total_mm) mean_rain_mm,
         AVG(may_mm) may_mm, AVG(jun_mm) jun_mm,AVG(jul_mm) jul_mm,AVG(aug_mm) aug_mm,
         MIN(may_aug_total_mm) min_rain_mm, MAX(may_aug_total_mm) max_rain_mm
         FROM weather'''+where+' GROUP BY year ORDER BY year',args)


@app.get('/api/weather/district')
def weather_district(district_key:str):
    return rows('SELECT year,may_mm,jun_mm,jul_mm,aug_mm,may_aug_total_mm FROM weather WHERE district_key=? ORDER BY year',(district_key,))


@app.get('/api/quality/summary')
def quality_summary(year:Optional[int]=Query(None,ge=2012,le=2025),province:Optional[str]=None):
    where,args=build_where([('year',year),('province',province)])
    return row('''SELECT COUNT(*) rows_total,
        SUM(CASE WHEN flags IS NOT NULL AND TRIM(flags)!='' THEN 1 ELSE 0 END) flagged_rows,
        SUM(CASE WHEN yield_kg_per_rai IS NULL THEN 1 ELSE 0 END) missing_yield,
        COUNT(DISTINCT district_key) districts,
        MIN(year) first_year,MAX(year) last_year
        FROM observed'''+where,args)


@lru_cache(maxsize=2)
def get_model(target):
    if target not in ('production','yield'):raise ValueError('Target')
    return load(ROOT/'models'/f'A0_{target}.joblib')


@app.post('/api/inference/2026/{district_key:path}')
def inference_2026(district_key:str):
    entry=row('SELECT * FROM forecast2026 WHERE district_key=?',(district_key,))
    if not entry: raise HTTPException(404,'District not found')
    if entry['status'] != 'forecast_available':
        raise HTTPException(409,'This district has no available 2025 source row; inference disabled')
    x=pd.DataFrame([{ 'province':entry['province'],'district':entry['district'],
        'yield_lag_1':entry['yield_lag_1'],
        'production_lag_1_tonnes':entry['production_lag_1_tonnes'],
        'planted_lag_1_rai':entry['planted_lag_1_rai'],
        'yield_mean_prev3_kg_per_rai':entry['yield_mean_prev3_kg_per_rai'],
        'production_mean_prev3_tonnes':entry['production_mean_prev3_tonnes'] }])
    p=float(max(0.0,get_model('production').predict(x)[0]))
    y=float(max(0.0,get_model('yield').predict(x)[0]))
    return {'district_key':district_key,'model_version':entry['model_version'],
            'production_tonnes':p,'yield_kg_per_rai':y,
            'matches_saved_csv':bool(abs(p-entry['production_tonnes'])<1e-7 and abs(y-entry['yield_kg_per_rai'])<1e-7),
            'saved_production_tonnes':entry['production_tonnes'],
            'saved_yield_kg_per_rai':entry['yield_kg_per_rai']}


@app.get('/api/model/manifest')
def get_manifest():
    return manifest()


@app.get('/api/export/forecast2026.csv')
def export_forecast():
    return csv_export(FORECAST_CSV)


@app.get('/api/export/nested-metrics.csv')
def export_metrics():
    return csv_export(NESTED_METRICS_CSV)


def csv_export(path):
    if not os.environ.get("R2_BUCKET"):
        return FileResponse(path, filename=path.name, media_type="text/csv")
    try:
        url = signed_download(path, manifest())
    except (RuntimeError, KeyError) as error:
        raise HTTPException(503, "CSV download is currently unavailable.") from error
    return RedirectResponse(url, status_code=302, headers={"Cache-Control": "no-store"})


@app.get('/api/export/model-metrics-with-baseline.csv')
def export_all_metrics():
    from fastapi.responses import Response
    scored = rows("""SELECT target, variant, years, n, MAE, RMSE, R2, Bias FROM model_summary
                     ORDER BY target, CASE variant WHEN 'BASE' THEN 0 WHEN 'A0' THEN 1
                     WHEN 'A1' THEN 2 WHEN 'A2' THEN 3 ELSE 4 END""")
    csv_text = pd.DataFrame(scored).to_csv(index=False)
    return Response(content=('\ufeff'+csv_text).encode('utf-8'), media_type='text/csv',
                    headers={'Content-Disposition':'attachment; filename="model_metrics_with_baseline.csv"'})
