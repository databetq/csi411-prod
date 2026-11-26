"""Add matched persistence baseline to prebuilt v3 database, without re-training models."""
from pathlib import Path
import sqlite3
import pandas as pd
try:
    from .baseline import make_baseline_frames
except ImportError:
    from baseline import make_baseline_frames

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT/'data_sources'
DB = ROOT/'backend'/'rice_ne.sqlite3'

def apply():
    ml = pd.read_csv(DATA/'ml_ready_all_rows.csv')
    candidates = pd.read_csv(DATA/'nested_predictions_A0_A3.csv')
    baseline, summaries, yearly = make_baseline_frames(ml, candidates)
    out = ROOT/'outputs';out.mkdir(exist_ok=True)
    baseline.to_csv(out/'baseline_predictions_2018_2023.csv',index=False,encoding='utf-8-sig')
    summaries.to_csv(out/'baseline_summary_2018_2023.csv',index=False,encoding='utf-8-sig')
    con = sqlite3.connect(DB)
    try:
        for name, data in [('model_predictions',baseline),('model_summary',summaries),('model_yearly',yearly)]:
            con.execute(f"DELETE FROM {name} WHERE variant='BASE'")
            data.columns=[c.lower() for c in data.columns] if name == 'model_predictions' else data.columns
            data.to_sql(name,con,if_exists='append',index=False)
        con.commit()
    finally:con.close()
    print('Matched persistence baseline added: ',len(baseline),'evaluation rows,',len(summaries),'overall scores')
    print(summaries.to_string(index=False))

if __name__=='__main__':apply()
