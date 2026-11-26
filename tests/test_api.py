from __future__ import annotations
import sys
import math
from pathlib import Path
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT))
from backend.app import app

client = TestClient(app)


def test_assets_and_openapi():
    assert client.get('/').status_code==200
    assert 'RICE NE' not in client.get('/').text or 'Rice NE Intelligence' in client.get('/').text
    for path in ['/assets/app.js','/assets/styles.css','/assets/react.production.min.js',
                 '/assets/react-dom.production.min.js','/assets/districts_simplified.geojson']:
        assert client.get(path).status_code==200, path
    assert client.get('/docs').status_code==200
    assert client.get('/api/health').json()['db_records']==4461


def test_filters_and_observed():
    f=client.get('/api/filters').json()
    assert len(f['provinces'])==20
    assert len(f['districts'])==322
    assert len(f['years'])==14
    o=client.get('/api/overview?year=2025').json()
    assert o['n_provinces']==20
    assert o['n_districts']==316
    trend=client.get('/api/trend').json()
    assert len(trend)==14
    assert all(x['production_tonnes']>=0 for x in trend)
    assert len(client.get('/api/province-ranking?year=2024').json())==20


def test_forecast_and_coverage():
    summ=client.get('/api/forecast/summary').json()
    assert summ['available_count']==316
    assert summ['missing_count']==6
    assert summ['registry_count']==322
    assert 14_300_000<summ['covered_production_tonnes']<14_400_000
    provinces=client.get('/api/forecast/provinces').json()
    assert len(provinces)==20
    assert math.isclose(sum(r['covered_production_tonnes'] for r in provinces),
                        summ['covered_production_tonnes'],abs_tol=1e-5)
    forecast=client.get('/api/forecast/districts?limit=400').json()
    assert len(forecast)==322
    assert len([r for r in forecast if r['status']!='forecast_available'])==6
    assert all(r['production_tonnes'] is None for r in forecast if r['status']!='forecast_available')
    assert client.get('/api/export/forecast2026.csv').status_code==200


def test_model_validation():
    summary=client.get('/api/model/summary').json()
    assert len(summary)==10
    assert sorted(set(x['target'] for x in summary))==['Production','Yield']
    assert {x['variant'] for x in summary}=={'BASE','A0','A1','A2','A3'}
    a0=next(x for x in summary if x['target']=='Production' and x['variant']=='A0')
    assert abs(a0['MAE']-8674.416)<.01
    assert a0['n']==1887
    base=next(x for x in summary if x['target']=='Production' and x['variant']=='BASE')
    assert abs(base['MAE']-10250.553102)<1e-4
    assert abs(base['RMSE']-18229.133893)<1e-4
    assert base['n']==a0['n']
    yield_base=next(x for x in summary if x['target']=='Yield' and x['variant']=='BASE')
    assert yield_base['R2']<0  # Valid: baseline worse than constant-mean reference
    assert abs(yield_base['MAE']-48.644327)<1e-4
    year=client.get('/api/model/yearly?target=Production').json()
    assert len(year)==30
    predictions=client.get('/api/model/predictions?target=Yield&variant=A0&limit=2000').json()
    assert len(predictions)==1879
    assert client.get('/api/model/summary?target=Invalid').status_code==422


def test_inference_parity_and_missing():
    forecasts=client.get('/api/forecast/districts?limit=400').json()
    good=[r for r in forecasts if r['status']=='forecast_available']
    missing=[r for r in forecasts if r['status']!='forecast_available']
    for entry in [good[i] for i in (0,40,110,200,315)]:
        resp=client.post('/api/inference/2026/'+entry['district_key'])
        assert resp.status_code==200, resp.text
        assert resp.json()['matches_saved_csv'] is True
    assert client.post('/api/inference/2026/'+missing[0]['district_key']).status_code==409
    assert client.get('/api/forecast/district?district_key=不存在').status_code==404


def test_weather_quality():
    wx=client.get('/api/weather/yearly').json()
    assert len(wx)==14
    assert min(r['mean_rain_mm'] for r in wx)>300
    quality=client.get('/api/quality/summary').json()
    assert quality['rows_total']==4461
    assert quality['missing_yield']==32
    assert quality['flagged_rows']==308


def test_frontend_syntax():
    import subprocess
    result=subprocess.run(['node','--check',str(ROOT/'frontend/assets/app.js')],capture_output=True,text=True)
    assert result.returncode==0,result.stderr


def test_baseline_same_rows_and_export():
    a=client.get('/api/model/predictions',params={'target':'Production','variant':'A0','limit':2500}).json()
    b=client.get('/api/model/predictions',params={'target':'Production','variant':'BASE','limit':2500}).json()
    assert len(a)==len(b)==1887
    assert {(r['district_key'],r['year']) for r in a}=={(r['district_key'],r['year']) for r in b}
    output=client.get('/api/export/model-metrics-with-baseline.csv')
    assert output.status_code==200 and b'BASE' in output.content and b'A0' in output.content
    yr=client.get('/api/model/yearly',params={'target':'Production'}).json()
    assert len([r for r in yr if r['variant']=='BASE'])==6
    local=client.get('/api/model/summary',params={'target':'Yield','province':'หนองคาย'}).json()
    assert len(local)==5 and {r['variant'] for r in local}=={'BASE','A0','A1','A2','A3'}
