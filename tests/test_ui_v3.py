"""Verify province-specific coverage and candidate metrics used by dashboard filters."""
from fastapi.testclient import TestClient
from backend.app import app
client=TestClient(app)


def test_forecast_coverage_province_denominator():
    r=client.get('/api/forecast/summary',params={'province':'หนองคาย'})
    assert r.status_code == 200
    obj=r.json()
    assert obj['registry_count']==9
    assert obj['available_count']==9
    assert obj['coverage_pct']==100.0
    assert 229_000 < obj['covered_production_tonnes'] < 231_000


def test_model_province_metrics_are_not_global():
    global_rows=client.get('/api/model/summary',params={'target':'Production'}).json()
    local_rows=client.get('/api/model/summary',params={'target':'Production','province':'หนองคาย'}).json()
    assert len(global_rows)==len(local_rows)==5
    assert {r['variant'] for r in local_rows}=={'BASE','A0','A1','A2','A3'}
    assert all(r['n'] < next(g['n'] for g in global_rows if g['variant']==r['variant']) for r in local_rows)
    assert next(r['MAE'] for r in global_rows if r['variant']=='A0') != next(r['MAE'] for r in local_rows if r['variant']=='A0')


def test_model_yearly_metrics_are_scoped():
    result=client.get('/api/model/yearly',params={'target':'Yield','province':'ขอนแก่น'})
    assert result.status_code==200
    rows=result.json()
    assert len(rows)==6*5
    assert {r['year'] for r in rows}==set(range(2018,2024))
    assert all(r['n']>0 for r in rows)


def test_saved_a0_forecast_unchanged():
    r=client.get('/api/meta')
    assert r.status_code==200
    assert r.json()['forecast_covered']==316
    assert r.json()['model_version']=='A0_rf_120_leaf20_seed42_refit_20261125_v2'
