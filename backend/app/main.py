from fastapi import FastAPI
from app.api import prediction, analytics, projects

app = FastAPI(title='MPLADS AI Guardian')

app.include_router(projects.router, prefix='/projects')
app.include_router(prediction.router, prefix='/prediction')
app.include_router(analytics.router, prefix='/analytics')

@app.get('/')
def health():
    return {'status':'running','project':'SIH260102 MPLADS AI Guardian'}
